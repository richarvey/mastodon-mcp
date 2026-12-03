/**
 * Account tools: profiles, follow, mute, block, relationships.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerAccountTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_own_account",
    "Get the authenticated user's account information. On Mastodon 5.0+ the result includes a `state` object (functional, confirmed, approved, error_code, error).",
    {
      allow_nonfunctional: z
        .boolean()
        .optional()
        .describe("Return account data even if the account is not usable yet, e.g. pending e-mail confirmation or approval (Mastodon 5.0+)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account, allow_nonfunctional }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>("/api/v1/accounts/verify_credentials", {
          allow_nonfunctional,
        });
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_get_account",
    "Get an account by its ID.",
    {
      id: z.string().describe("The account ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/accounts/${id}`);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_lookup_account",
    "Look up an account by username@domain.",
    {
      acct: z.string().describe("The username@domain to look up"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ acct, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>("/api/v1/accounts/lookup", { acct });
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_get_account_statuses",
    "Get statuses posted by an account.",
    {
      id: z.string().describe("The account ID"),
      only_media: z.boolean().optional().describe("Only show statuses with media"),
      pinned: z.boolean().optional().describe("Only show pinned statuses"),
      exclude_replies: z.boolean().optional().describe("Exclude replies"),
      exclude_reblogs: z.boolean().optional().describe("Exclude reblogs"),
      exclude_direct: z.boolean().optional().describe("Exclude direct (private mention) statuses (Mastodon 4.6+)"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/accounts/${params.id}/statuses`, {
          only_media: params.only_media,
          pinned: params.pinned,
          exclude_replies: params.exclude_replies,
          exclude_reblogs: params.exclude_reblogs,
          exclude_direct: params.exclude_direct,
          max_id: params.max_id,
          since_id: params.since_id,
          limit: params.limit,
        });
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_follow_account",
    "Follow an account.",
    {
      id: z.string().describe("The account ID to follow"),
      reblogs: z.boolean().optional().describe("Show reblogs from this account (default true)"),
      notify: z.boolean().optional().describe("Receive notifications when this account posts"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.reblogs !== undefined) body.reblogs = params.reblogs;
        if (params.notify !== undefined) body.notify = params.notify;
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${params.id}/follow`, body);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_unfollow_account",
    "Unfollow an account.",
    {
      id: z.string().describe("The account ID to unfollow"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${id}/unfollow`);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_mute_account",
    "Mute an account.",
    {
      id: z.string().describe("The account ID to mute"),
      notifications: z.boolean().optional().describe("Also mute notifications (default true)"),
      duration: z.number().optional().describe("Mute duration in seconds (0 = indefinite)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.notifications !== undefined) body.notifications = params.notifications;
        if (params.duration !== undefined) body.duration = params.duration;
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${params.id}/mute`, body);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_unmute_account",
    "Unmute an account.",
    {
      id: z.string().describe("The account ID to unmute"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${id}/unmute`);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_block_account",
    "Block an account.",
    {
      id: z.string().describe("The account ID to block"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${id}/block`);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_unblock_account",
    "Unblock an account.",
    {
      id: z.string().describe("The account ID to unblock"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/accounts/${id}/unblock`);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_get_relationships",
    "Get relationship information for given account IDs.",
    {
      ids: z.array(z.string()).describe("Array of account IDs to check"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ ids, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const params: Record<string, string> = {};
        ids.forEach((id, i) => {
          params[`id[${i}]`] = id;
        });
        const result = await client.get<unknown[]>("/api/v1/accounts/relationships", params);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_get_followers",
    "Get an account's followers.",
    {
      id: z.string().describe("The account ID"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 80)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/accounts/${params.id}/followers`, {
          max_id: params.max_id,
          since_id: params.since_id,
          limit: params.limit,
        });
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );

  server.tool(
    "mastodon_get_following",
    "Get accounts that an account is following.",
    {
      id: z.string().describe("The account ID"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 80)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/accounts/${params.id}/following`, {
          max_id: params.max_id,
          since_id: params.since_id,
          limit: params.limit,
        });
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        };
      }
    },
  );
}
