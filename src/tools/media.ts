/**
 * Media tools: upload, update, get media attachments.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { AccountResolver } from "../lib/account-resolver.js";

export function registerMediaTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_upload_media",
    "Upload a media attachment from a local file path.",
    {
      file_path: z.string().describe("Path to the file to upload"),
      description: z.string().optional().describe("Alt text description for the media"),
      focus: z.string().optional().describe("Focal point as 'x,y' (-1.0 to 1.0)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);

        const fileData = await readFile(params.file_path);
        const fileName = basename(params.file_path);

        const formData = new FormData();
        formData.set("file", new Blob([fileData]), fileName);
        if (params.description) formData.set("description", params.description);
        if (params.focus) formData.set("focus", params.focus);

        const result = await client.postForm<Record<string, unknown>>("/api/v2/media", formData);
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
    "mastodon_update_media",
    "Update a media attachment's metadata (alt text, focal point).",
    {
      id: z.string().describe("The media attachment ID"),
      description: z.string().optional().describe("Alt text description"),
      focus: z.string().optional().describe("Focal point as 'x,y' (-1.0 to 1.0)"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async (params) => {
      try {
        const { client } = resolver.resolveClient(params.account);
        const body: Record<string, unknown> = {};
        if (params.description !== undefined) body.description = params.description;
        if (params.focus) body.focus = params.focus;
        const result = await client.put<Record<string, unknown>>(`/api/v1/media/${params.id}`, body);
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
    "mastodon_get_media",
    "Get a media attachment by ID.",
    {
      id: z.string().describe("The media attachment ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        const result = await client.get<Record<string, unknown>>(`/api/v1/media/${id}`);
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
    "mastodon_delete_media",
    "Delete a media attachment that is not attached to a status (Mastodon 4.4+).",
    {
      id: z.string().describe("The media attachment ID"),
      account: z.string().optional().describe("Account handle (username@instance)"),
    },
    async ({ id, account }) => {
      try {
        const { client } = resolver.resolveClient(account);
        await client.delete(`/api/v1/media/${id}`);
        return {
          content: [{ type: "text" as const, text: `Media attachment ${id} deleted.` }],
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
