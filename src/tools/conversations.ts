/**
 * Conversation tools: manage direct message conversations.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerConversationTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_conversations",
    "Get direct message conversations.",
    {
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>("/api/v1/conversations", {
          max_id: params.max_id,
          since_id: params.since_id,
          min_id: params.min_id,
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
    "mastodon_delete_conversation",
    "Delete a conversation.",
    {
      id: z.string().describe("The conversation ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.delete(`/api/v1/conversations/${id}`);
        return {
          content: [{ type: "text" as const, text: `Conversation ${id} deleted.` }],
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
    "mastodon_mark_conversation_read",
    "Mark a conversation as read.",
    {
      id: z.string().describe("The conversation ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/conversations/${id}/read`);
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
