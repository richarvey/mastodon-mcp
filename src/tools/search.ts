/**
 * Search tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerSearchTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_search",
    "Search for accounts, statuses, or hashtags.",
    {
      q: z.string().describe("The search query (must not be empty)"),
      type: z
        .enum(["accounts", "statuses", "hashtags"])
        .optional()
        .describe("Type of results to return"),
      resolve: z.boolean().optional().describe("Attempt WebFinger lookup for remote accounts"),
      following: z.boolean().optional().describe("Only return accounts the user follows"),
      account_id: z.string().optional().describe("Filter results by account ID"),
      exclude_unreviewed: z.boolean().optional().describe("Exclude unreviewed tags"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      offset: z.number().optional().describe("Offset for pagination"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      // Mastodon 5.0 rejects empty search queries with HTTP 400; fail early with a clear message.
      if (params.q.trim() === "") {
        return {
          content: [{ type: "text" as const, text: "Error: the search query `q` must not be empty." }],
          isError: true,
        };
      }
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<Record<string, unknown>>("/api/v2/search", {
          q: params.q,
          type: params.type,
          resolve: params.resolve,
          following: params.following,
          account_id: params.account_id,
          exclude_unreviewed: params.exclude_unreviewed,
          max_id: params.max_id,
          min_id: params.min_id,
          limit: params.limit,
          offset: params.offset,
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
