/**
 * Status tools: create, get, delete, edit, boost, favourite, bookmark, context, scheduled.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";
import { run } from "../lib/tool-result.js";

export function registerStatusTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_create_status",
    "Create a new status (toot) on Mastodon.",
    {
      status: z.string().optional().describe("The text content of the status"),
      media_ids: z.array(z.string()).optional().describe("Array of media attachment IDs"),
      in_reply_to_id: z.string().optional().describe("ID of the status being replied to"),
      quoted_status_id: z
        .string()
        .optional()
        .describe("ID of a status to quote (Mastodon 4.5+). Check the status's `quote_approval.current_user` first: quoting is refused when it is `denied`"),
      quote_approval_policy: z
        .enum(["public", "followers", "nobody"])
        .optional()
        .describe("Who may quote this status (Mastodon 4.5+; defaults to the user's setting)"),
      sensitive: z.boolean().optional().describe("Mark status as sensitive"),
      spoiler_text: z.string().optional().describe("Content warning text"),
      visibility: z
        .enum(["public", "unlisted", "private", "direct"])
        .optional()
        .describe("Status visibility"),
      scheduled_at: z.string().optional().describe("ISO 8601 datetime to schedule the status"),
      language: z.string().optional().describe("ISO 639 language code"),
      poll_options: z.array(z.string()).optional().describe("Poll options (2-4 choices)"),
      poll_expires_in: z.number().optional().describe("Poll duration in seconds"),
      poll_multiple: z.boolean().optional().describe("Allow multiple poll choices"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);

        const body: Record<string, unknown> = {};
        if (params.status) body.status = params.status;
        if (params.media_ids) body.media_ids = params.media_ids;
        if (params.in_reply_to_id) body.in_reply_to_id = params.in_reply_to_id;
        if (params.quoted_status_id) body.quoted_status_id = params.quoted_status_id;
        if (params.quote_approval_policy) body.quote_approval_policy = params.quote_approval_policy;
        if (params.sensitive !== undefined) body.sensitive = params.sensitive;
        if (params.spoiler_text) body.spoiler_text = params.spoiler_text;
        if (params.visibility) body.visibility = params.visibility;
        if (params.scheduled_at) body.scheduled_at = params.scheduled_at;
        if (params.language) body.language = params.language;
        if (params.poll_options) {
          body.poll = {
            options: params.poll_options,
            expires_in: params.poll_expires_in || 86400,
            multiple: params.poll_multiple || false,
          };
        }

        const result = await client.post<Record<string, unknown>>("/api/v1/statuses", body);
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
    "mastodon_get_status",
    "Get a status by its ID.",
    {
      id: z.string().describe("The status ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/statuses/${id}`);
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
    "mastodon_delete_status",
    "Delete a status by its ID. Returns the deleted status with its source text, so it can be redrafted.",
    {
      id: z.string().describe("The status ID"),
      delete_media: z
        .boolean()
        .optional()
        .describe("Also delete the status's media attachments immediately instead of keeping them for a redraft (Mastodon 4.4+)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, delete_media, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.delete<Record<string, unknown>>(`/api/v1/statuses/${id}`, { delete_media });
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
    "mastodon_edit_status",
    "Edit an existing status.",
    {
      id: z.string().describe("The status ID to edit"),
      status: z.string().optional().describe("New text content"),
      media_ids: z.array(z.string()).optional().describe("New media attachment IDs"),
      sensitive: z.boolean().optional().describe("Mark as sensitive"),
      spoiler_text: z.string().optional().describe("Content warning text"),
      language: z.string().optional().describe("ISO 639 language code"),
      quote_approval_policy: z
        .enum(["public", "followers", "nobody"])
        .optional()
        .describe("Who may quote this status (Mastodon 4.5+; defaults to the user's setting)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.quote_approval_policy) body.quote_approval_policy = params.quote_approval_policy;
        if (params.status) body.status = params.status;
        if (params.media_ids) body.media_ids = params.media_ids;
        if (params.sensitive !== undefined) body.sensitive = params.sensitive;
        if (params.spoiler_text) body.spoiler_text = params.spoiler_text;
        if (params.language) body.language = params.language;

        const result = await client.put<Record<string, unknown>>(`/api/v1/statuses/${params.id}`, body);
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
    "mastodon_boost_status",
    "Boost (reblog) a status.",
    {
      id: z.string().describe("The status ID to boost"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/reblog`);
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
    "mastodon_unboost_status",
    "Undo a boost (reblog) of a status.",
    {
      id: z.string().describe("The status ID to unboost"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/unreblog`);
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
    "mastodon_favourite_status",
    "Favourite a status.",
    {
      id: z.string().describe("The status ID to favourite"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/favourite`);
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
    "mastodon_unfavourite_status",
    "Remove a favourite from a status.",
    {
      id: z.string().describe("The status ID to unfavourite"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/unfavourite`);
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
    "mastodon_bookmark_status",
    "Bookmark a status.",
    {
      id: z.string().describe("The status ID to bookmark"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/bookmark`);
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
    "mastodon_unbookmark_status",
    "Remove a bookmark from a status.",
    {
      id: z.string().describe("The status ID to unbookmark"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.post<Record<string, unknown>>(`/api/v1/statuses/${id}/unbookmark`);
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
    "mastodon_get_status_context",
    "Get the context (ancestors and descendants) of a status.",
    {
      id: z.string().describe("The status ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/statuses/${id}/context`);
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
    "mastodon_list_scheduled_statuses",
    "List scheduled statuses.",
    {
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<unknown[]>("/api/v1/scheduled_statuses");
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
    "mastodon_cancel_scheduled_status",
    "Cancel a scheduled status.",
    {
      id: z.string().describe("The scheduled status ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.delete(`/api/v1/scheduled_statuses/${id}`);
        return {
          content: [{ type: "text" as const, text: `Scheduled status ${id} cancelled.` }],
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
    "mastodon_get_status_quotes",
    "List the statuses that quote one of the authenticated user's statuses (Mastodon 4.5+).",
    {
      id: z.string().describe("The ID of the quoted status"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 20, max 40)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account, ...query }) =>
      run(() => resolver.resolveClient(account).client.get(`/api/v1/statuses/${id}/quotes`, query)),
  );

  server.tool(
    "mastodon_revoke_status_quote",
    "Revoke someone's quote of one of the authenticated user's statuses, detaching the quoting status from it (Mastodon 4.5+). Returns the quoting status.",
    {
      id: z.string().describe("The ID of the authenticated user's status that was quoted"),
      quoting_status_id: z.string().describe("The ID of the status that quotes it"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, quoting_status_id, account }) =>
      run(() =>
        resolver.resolveClient(account).client.post(`/api/v1/statuses/${id}/quotes/${quoting_status_id}/revoke`),
      ),
  );

  server.tool(
    "mastodon_set_status_quote_policy",
    "Change who may quote one of the authenticated user's statuses, without editing it (Mastodon 4.5+).",
    {
      id: z.string().describe("The status ID"),
      quote_approval_policy: z.enum(["public", "followers", "nobody"]).describe("Who may quote this status"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, quote_approval_policy, account }) =>
      run(() =>
        resolver
          .resolveClient(account)
          .client.put(`/api/v1/statuses/${id}/interaction_policy`, { quote_approval_policy }),
      ),
  );
}
