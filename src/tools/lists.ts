/**
 * List tools: create, manage, and populate lists.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerListTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_lists",
    "Get all lists.",
    {
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<unknown[]>("/api/v1/lists");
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
    "mastodon_get_list",
    "Get a single list by ID.",
    {
      id: z.string().describe("The list ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/lists/${id}`);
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
    "mastodon_create_list",
    "Create a new list.",
    {
      title: z.string().describe("The title of the list"),
      replies_policy: z
        .enum(["followed", "list", "none"])
        .optional()
        .describe("Which replies to show (followed, list, none)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = { title: params.title };
        if (params.replies_policy) body.replies_policy = params.replies_policy;
        const result = await client.post<Record<string, unknown>>("/api/v1/lists", body);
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
    "mastodon_update_list",
    "Update a list.",
    {
      id: z.string().describe("The list ID"),
      title: z.string().optional().describe("New title"),
      replies_policy: z
        .enum(["followed", "list", "none"])
        .optional()
        .describe("Which replies to show"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.title) body.title = params.title;
        if (params.replies_policy) body.replies_policy = params.replies_policy;
        const result = await client.put<Record<string, unknown>>(`/api/v1/lists/${params.id}`, body);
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
    "mastodon_delete_list",
    "Delete a list.",
    {
      id: z.string().describe("The list ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.delete(`/api/v1/lists/${id}`);
        return {
          content: [{ type: "text" as const, text: `List ${id} deleted.` }],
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
    "mastodon_get_list_accounts",
    "Get accounts in a list.",
    {
      id: z.string().describe("The list ID"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 80)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const result = await client.get<unknown[]>(`/api/v1/lists/${params.id}/accounts`, {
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
    "mastodon_add_list_accounts",
    "Add accounts to a list.",
    {
      id: z.string().describe("The list ID"),
      account_ids: z.array(z.string()).describe("Array of account IDs to add"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        await client.post(`/api/v1/lists/${params.id}/accounts`, {
          account_ids: params.account_ids,
        });
        return {
          content: [{ type: "text" as const, text: `Added ${params.account_ids.length} account(s) to list ${params.id}.` }],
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
    "mastodon_remove_list_accounts",
    "Remove accounts from a list.",
    {
      id: z.string().describe("The list ID"),
      account_ids: z.array(z.string()).describe("Array of account IDs to remove"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        await client.delete(`/api/v1/lists/${params.id}/accounts`, { account_ids: params.account_ids });
        return {
          content: [{ type: "text" as const, text: `Removed ${params.account_ids.length} account(s) from list ${params.id}.` }],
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
