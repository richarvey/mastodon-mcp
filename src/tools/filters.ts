/**
 * Filter tools: create and manage content filters (v2 API).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerFilterTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_filters",
    "Get all content filters.",
    {
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<unknown[]>("/api/v2/filters");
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
    "mastodon_get_filter",
    "Get a content filter by ID.",
    {
      id: z.string().describe("The filter ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v2/filters/${id}`);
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
    "mastodon_create_filter",
    "Create a new content filter.",
    {
      title: z.string().describe("Title of the filter"),
      context: z
        .array(z.enum(["home", "notifications", "public", "thread", "account"]))
        .describe("Where the filter should be applied"),
      filter_action: z
        .enum(["warn", "hide", "blur"])
        .optional()
        .describe("Action to take: warn, hide, or blur media (blur needs Mastodon 4.4+; default warn)"),
      expires_in: z.number().optional().describe("Filter expiry in seconds (null for permanent)"),
      keywords: z
        .array(
          z.object({
            keyword: z.string().describe("The keyword to filter"),
            whole_word: z.boolean().optional().describe("Match whole word only"),
          }),
        )
        .optional()
        .describe("Keywords to filter"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {
          title: params.title,
          context: params.context,
        };
        if (params.filter_action) body.filter_action = params.filter_action;
        if (params.expires_in !== undefined) body.expires_in = params.expires_in;
        if (params.keywords) {
          body.keywords_attributes = params.keywords.map((k) => ({
            keyword: k.keyword,
            whole_word: k.whole_word ?? false,
          }));
        }
        const result = await client.post<Record<string, unknown>>("/api/v2/filters", body);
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
    "mastodon_update_filter",
    "Update a content filter.",
    {
      id: z.string().describe("The filter ID"),
      title: z.string().optional().describe("New title"),
      context: z
        .array(z.enum(["home", "notifications", "public", "thread", "account"]))
        .optional()
        .describe("Where the filter should be applied"),
      filter_action: z
        .enum(["warn", "hide", "blur"])
        .optional()
        .describe("Action to take: warn, hide, or blur media (blur needs Mastodon 4.4+)"),
      expires_in: z.number().optional().describe("Filter expiry in seconds"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.title) body.title = params.title;
        if (params.context) body.context = params.context;
        if (params.filter_action) body.filter_action = params.filter_action;
        if (params.expires_in !== undefined) body.expires_in = params.expires_in;
        const result = await client.put<Record<string, unknown>>(`/api/v2/filters/${params.id}`, body);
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
    "mastodon_delete_filter",
    "Delete a content filter.",
    {
      id: z.string().describe("The filter ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.delete(`/api/v2/filters/${id}`);
        return {
          content: [{ type: "text" as const, text: `Filter ${id} deleted.` }],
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
