/**
 * Account management tools: add, complete auth, list, remove accounts.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountStore } from "../auth/store.js";
import { MastodonClient } from "../lib/mastodon-client.js";

const REDIRECT_URI = "urn:ietf:wg:oauth:2.0:oob";
const SCOPES = "read write follow push";

/** Mastodon API version (`api_versions.mastodon`) that introduced sign-up through OAuth, i.e. Mastodon 5.0. */
const SIGNUP_API_VERSION = 12;

/** `state` attribute of the CredentialAccount entity (Mastodon 5.0+). */
interface AccountState {
  functional: boolean;
  confirmed: boolean;
  approved: boolean;
  error_code: string | null;
  error: string | null;
}

async function getMastodonApiVersion(instanceUrl: string): Promise<number | undefined> {
  try {
    const info = await MastodonClient.unauthenticated<{
      api_versions?: { mastodon?: number };
    }>(instanceUrl, "GET", "/api/v2/instance");
    return info.api_versions?.mastodon;
  } catch {
    return undefined;
  }
}

function describeAccountState(state?: AccountState): string {
  if (!state || state.functional) return "";
  const reason = state.error ?? state.error_code ?? "unknown reason";
  return `\n\nNote: this account is not usable yet (${reason}). Most tools will fail until that is resolved; check progress with mastodon_get_own_account and allow_nonfunctional set to true.`;
}

export function registerAccountManagementTools(server: McpServer, store: AccountStore): void {
  server.tool(
    "mastodon_add_account",
    "Start adding a Mastodon account. Registers an app on the instance and returns an authorization URL for the user to visit. Set `signup` to create a brand new account on the instance instead of logging in to an existing one (Mastodon 5.0+).",
    {
      instance: z.string().describe("The Mastodon instance URL (e.g., mastodon.social)"),
      signup: z
        .boolean()
        .optional()
        .describe("Send the user to the instance's sign-up page instead of the log-in page (OAuth `prompt=create`, requires Mastodon 5.0+)"),
    },
    async ({ instance, signup }) => {
      const instanceUrl = instance.startsWith("http") ? instance : `https://${instance}`;

      try {
        // Register app on the instance
        const app = await MastodonClient.unauthenticated<{
          client_id: string;
          client_secret: string;
        }>(instanceUrl, "POST", "/api/v1/apps", {
          client_name: "mastodon-mcp",
          redirect_uris: REDIRECT_URI,
          scopes: SCOPES,
          website: "https://codeberg.org/ric_harvey/mastodon-mcp",
        });

        const authUrl = `${instanceUrl}/oauth/authorize?client_id=${app.client_id}&scope=${encodeURIComponent(SCOPES)}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code${signup ? "&prompt=create" : ""}`;

        // Sign-up through the OAuth flow arrived with Mastodon 5.0 (API version 12).
        // Older servers ignore `prompt=create` and show the normal log-in page.
        let signupNote = "";
        if (signup) {
          const apiVersion = await getMastodonApiVersion(instanceUrl);
          signupNote =
            apiVersion !== undefined && apiVersion >= SIGNUP_API_VERSION
              ? "\n\nThis link opens the instance's sign-up page. The new account may need e-mail confirmation or moderator approval before it can be used."
              : `\n\nNote: ${instanceUrl} does not appear to support sign-up through OAuth (needs Mastodon 5.0+), so this link will most likely show the normal log-in page.`;
        }

        store.setPendingOAuth({
          instance: instanceUrl,
          clientId: app.client_id,
          clientSecret: app.client_secret,
          authUrl,
          redirectUri: REDIRECT_URI,
        });
        await store.save();

        return {
          content: [
            {
              type: "text" as const,
              text: `App registered on ${instanceUrl}.\n\nPlease visit this URL to authorize:\n${authUrl}${signupNote}\n\nAfter authorizing, you'll receive a code. Use mastodon_complete_auth with that code to finish setup.`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Failed to register app on ${instanceUrl}: ${err instanceof Error ? err.message : String(err)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_complete_auth",
    "Complete the OAuth flow by providing the authorization code received after visiting the auth URL.",
    {
      code: z.string().describe("The authorization code from the OAuth flow"),
    },
    async ({ code }) => {
      const pending = store.getPendingOAuth();
      if (!pending) {
        return {
          content: [
            {
              type: "text" as const,
              text: "No pending OAuth flow. Use mastodon_add_account first.",
            },
          ],
          isError: true,
        };
      }

      try {
        const token = await MastodonClient.unauthenticated<{
          access_token: string;
        }>(pending.instance, "POST", "/oauth/token", {
          client_id: pending.clientId,
          client_secret: pending.clientSecret,
          redirect_uri: pending.redirectUri,
          grant_type: "authorization_code",
          code: code.trim(),
          scope: SCOPES,
        });

        // Verify credentials and get username
        const client = new MastodonClient({
          instanceUrl: pending.instance,
          accessToken: token.access_token,
        });
        // `allow_nonfunctional` (Mastodon 5.0+) lets this succeed for accounts that were just
        // created through the OAuth sign-up flow and are still pending confirmation or approval.
        // Older servers ignore the parameter.
        const account = await client.get<{ username: string; state?: AccountState }>(
          "/api/v1/accounts/verify_credentials",
          { allow_nonfunctional: true },
        );

        store.addAccount({
          username: account.username,
          instance: pending.instance,
          accessToken: token.access_token,
          clientId: pending.clientId,
          clientSecret: pending.clientSecret,
        });
        store.clearPendingOAuth();
        await store.save();

        const handle = `${account.username}@${pending.instance.replace(/^https?:\/\//, "")}`;
        return {
          content: [
            {
              type: "text" as const,
              text: `Successfully authenticated as ${handle}. Account added.${describeAccountState(account.state)}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Failed to complete OAuth: ${err instanceof Error ? err.message : String(err)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_list_accounts",
    "List all configured Mastodon accounts.",
    {},
    async () => {
      const accounts = store.getAccounts();
      if (accounts.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: "No accounts configured. Use mastodon_add_account to add one.",
            },
          ],
        };
      }

      const list = accounts
        .map((a) => `- ${store.accountHandle(a)}`)
        .join("\n");
      return {
        content: [
          {
            type: "text" as const,
            text: `Configured accounts:\n${list}`,
          },
        ],
      };
    },
  );

  server.tool(
    "mastodon_remove_account",
    "Remove a configured Mastodon account and revoke its access token.",
    {
      account: z
        .string()
        .describe("Account handle to remove (format: username@instance)"),
    },
    async ({ account: handle }) => {
      const account = store.getAccountByHandle(handle);
      if (!account) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Account "${handle}" not found.`,
            },
          ],
          isError: true,
        };
      }

      // Try to revoke token
      try {
        const instanceUrl = account.instance.startsWith("http")
          ? account.instance
          : `https://${account.instance}`;
        await MastodonClient.unauthenticated(instanceUrl, "POST", "/oauth/revoke", {
          client_id: account.clientId,
          client_secret: account.clientSecret,
          token: account.accessToken,
        });
      } catch {
        // Token revocation is best-effort
      }

      store.removeAccount(account.username, account.instance);
      await store.save();

      return {
        content: [
          {
            type: "text" as const,
            text: `Account "${handle}" removed.`,
          },
        ],
      };
    },
  );
}
