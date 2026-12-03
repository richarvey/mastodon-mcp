/**
 * Timeline tools: home, public, hashtag, list timelines.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerTimelineTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_timeline_home",
    "Get the home timeline. The exclude_* filters are applied server-side and require Mastodon 5.0+ (ignored by older servers).",
    {
      exclude_direct: z.boolean().optional().describe("Exclude direct (private mention) statuses (Mastodon 5.0+)"),
      exclude_reblogs: z.boolean().optional().describe("Exclude boosts (Mastodon 5.0+)"),
      exclude_quotes: z.boolean().optional().describe("Exclude quote posts (Mastodon 5.0+)"),
      exclude_replies: z.boolean().optional().describe("Exclude replies (Mastodon 5.0+)"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>("/api/v1/timelines/home", {
          exclude_direct: params.exclude_direct,
          exclude_reblogs: params.exclude_reblogs,
          exclude_quotes: params.exclude_quotes,
          exclude_replies: params.exclude_replies,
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
    "mastodon_get_timeline_public",
    "Get the public timeline.",
    {
      local: z.boolean().optional().describe("Show only local statuses"),
      remote: z.boolean().optional().describe("Show only remote statuses"),
      only_media: z.boolean().optional().describe("Show only statuses with media"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>("/api/v1/timelines/public", {
          local: params.local,
          remote: params.remote,
          only_media: params.only_media,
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
    "mastodon_get_timeline_hashtag",
    "Get the timeline for a specific hashtag.",
    {
      hashtag: z.string().describe("The hashtag (without the # symbol)"),
      local: z.boolean().optional().describe("Show only local statuses"),
      only_media: z.boolean().optional().describe("Show only statuses with media"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/timelines/tag/${encodeURIComponent(params.hashtag)}`, {
          local: params.local,
          only_media: params.only_media,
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
    "mastodon_get_timeline_list",
    "Get the timeline for a specific list.",
    {
      list_id: z.string().describe("The list ID"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      min_id: z.string().optional().describe("Return results immediately newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/timelines/list/${params.list_id}`, {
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
}
