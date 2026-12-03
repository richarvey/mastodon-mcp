/**
 * Notification tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";
import { QueryParams } from "../lib/mastodon-client.js";
import { run } from "../lib/tool-result.js";

const NOTIFICATION_TYPES =
  "mention, status, reblog, follow, follow_request, favourite, poll, update, quote, quoted_update, added_to_collection, collection_update, severed_relationships, moderation_warning, annual_report, admin.sign_up, admin.report";

export function registerNotificationTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_notifications",
    "Get notifications for the authenticated user.",
    {
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 15, max 30)"),
      types: z
        .array(z.string())
        .optional()
        .describe(`Only include these notification types (${NOTIFICATION_TYPES})`),
      exclude_types: z
        .array(z.string())
        .optional()
        .describe("Exclude notification types"),
      account_id: z.string().optional().describe("Filter by account ID"),
      include_filtered: z.boolean().optional().describe("Include notifications filtered by the user's notification policy"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const queryParams: QueryParams = {
          max_id: params.max_id,
          since_id: params.since_id,
          min_id: params.min_id,
          limit: params.limit,
          account_id: params.account_id,
          include_filtered: params.include_filtered,
          types: params.types,
          exclude_types: params.exclude_types,
        };
        const result = await client.get<unknown[]>("/api/v1/notifications", queryParams);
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
    "mastodon_get_notification",
    "Get a single notification by ID.",
    {
      id: z.string().describe("The notification ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/notifications/${id}`);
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
    "mastodon_dismiss_notification",
    "Dismiss a single notification.",
    {
      id: z.string().describe("The notification ID to dismiss"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.post(`/api/v1/notifications/${id}/dismiss`);
        return {
          content: [{ type: "text" as const, text: `Notification ${id} dismissed.` }],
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
    "mastodon_clear_notifications",
    "Clear all notifications.",
    {
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.post("/api/v1/notifications/clear");
        return {
          content: [{ type: "text" as const, text: "All notifications cleared." }],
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
    "mastodon_get_grouped_notifications",
    "Get notifications grouped the way the Mastodon web interface shows them, e.g. one entry for everyone who favourited a post (Mastodon 4.3+). Returns `notification_groups` plus the deduplicated `accounts` and `statuses` they refer to.",
    {
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of groups (default 40, max 80)"),
      types: z.array(z.string()).optional().describe(`Only include these notification types (${NOTIFICATION_TYPES})`),
      exclude_types: z.array(z.string()).optional().describe("Exclude notification types"),
      grouped_types: z
        .array(z.string())
        .optional()
        .describe("Types that may be grouped together (default: favourite, reblog, follow)"),
      expand_accounts: z
        .enum(["full", "partial_avatars"])
        .optional()
        .describe("Return full accounts (default) or only partial ones for accounts that are just shown as avatars"),
      include_filtered: z.boolean().optional().describe("Include notifications filtered by the user's notification policy"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account, ...query }) =>
      run(() => resolver.resolveClient(account).client.get("/api/v2/notifications", query)),
  );

  server.tool(
    "mastodon_get_notification_group",
    "Get a single notification group by its group key (Mastodon 4.3+).",
    {
      group_key: z.string().describe("The group key, from mastodon_get_grouped_notifications"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ group_key, account }) =>
      run(() =>
        resolver.resolveClient(account).client.get(`/api/v2/notifications/${encodeURIComponent(group_key)}`),
      ),
  );

  server.tool(
    "mastodon_get_notification_group_accounts",
    "List all accounts that triggered the notifications in a group (Mastodon 4.3+).",
    {
      group_key: z.string().describe("The group key, from mastodon_get_grouped_notifications"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 80)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ group_key, account, ...query }) =>
      run(() =>
        resolver
          .resolveClient(account)
          .client.get(`/api/v2/notifications/${encodeURIComponent(group_key)}/accounts`, query),
      ),
  );

  server.tool(
    "mastodon_dismiss_notification_group",
    "Dismiss every notification in a group (Mastodon 4.3+).",
    {
      group_key: z.string().describe("The group key to dismiss"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ group_key, account }) =>
      run(async () => {
        await resolver
          .resolveClient(account)
          .client.post(`/api/v2/notifications/${encodeURIComponent(group_key)}/dismiss`);
        return `Notification group ${group_key} dismissed.`;
      }),
  );

  server.tool(
    "mastodon_get_unread_notification_count",
    "Get the number of unread notification groups (Mastodon 4.3+).",
    {
      limit: z.number().optional().describe("Maximum count to report (default 100, max 1000)"),
      types: z.array(z.string()).optional().describe("Only count these notification types"),
      exclude_types: z.array(z.string()).optional().describe("Notification types to leave out of the count"),
      grouped_types: z.array(z.string()).optional().describe("Types that may be grouped together"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account, ...query }) =>
      run(() => resolver.resolveClient(account).client.get("/api/v2/notifications/unread_count", query)),
  );
}
