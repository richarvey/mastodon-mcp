/**
 * Notification tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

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
        .describe("Filter by notification types (mention, status, reblog, follow, follow_request, favourite, poll, update)"),
      exclude_types: z
        .array(z.string())
        .optional()
        .describe("Exclude notification types"),
      account_id: z.string().optional().describe("Filter by account ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const queryParams: Record<string, string | number | boolean | undefined> = {
          max_id: params.max_id,
          since_id: params.since_id,
          min_id: params.min_id,
          limit: params.limit,
          account_id: params.account_id,
        };
        // Handle array params
        if (params.types) {
          params.types.forEach((t, i) => {
            queryParams[`types[${i}]`] = t;
          });
        }
        if (params.exclude_types) {
          params.exclude_types.forEach((t, i) => {
            queryParams[`exclude_types[${i}]`] = t;
          });
        }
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
}
