/**
 * Profile tools (Mastodon 4.6+): the dedicated profile editing API, plus
 * endorsements and featured hashtags shown on the profile (Mastodon 4.4+).
 */

import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";
import { run } from "../lib/tool-result.js";

const accountParam = z.string().optional().describe("Account handle (username@instance)");

export function registerProfileTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_profile",
    "Get the authenticated user's profile for editing (Mastodon 4.6+). Unlike mastodon_get_own_account, `note` and `fields` are raw text rather than HTML.",
    {
      account: accountParam,
    },
    async ({ account }) => run(() => resolver.resolveClient(account).client.get("/api/v1/profile")),
  );

  server.tool(
    "mastodon_update_profile",
    "Update the authenticated user's profile (Mastodon 4.6+). Only the provided fields are changed.",
    {
      display_name: z.string().optional().describe("Display name"),
      note: z.string().optional().describe("Bio, as plain text"),
      avatar_path: z.string().optional().describe("Path to a local image file to use as avatar"),
      avatar_description: z.string().optional().describe("Alt text for the avatar"),
      header_path: z.string().optional().describe("Path to a local image file to use as header"),
      header_description: z.string().optional().describe("Alt text for the header"),
      locked: z.boolean().optional().describe("Require follow requests to be approved manually"),
      bot: z.boolean().optional().describe("Mark the account as automated"),
      discoverable: z.boolean().optional().describe("Feature the profile and posts in discovery algorithms"),
      hide_collections: z.boolean().optional().describe("Hide follows and followers on the profile"),
      indexable: z.boolean().optional().describe("Include public posts in search results"),
      show_media: z.boolean().optional().describe("Show the Media tab on the profile"),
      show_media_replies: z.boolean().optional().describe("Include media from replies in the Media tab"),
      show_featured: z.boolean().optional().describe("Show the Featured tab on the profile"),
      attribution_domains: z
        .array(z.string())
        .optional()
        .describe("Domains allowed to credit this account in link previews (replaces the current list)"),
      fields: z
        .array(z.object({ name: z.string(), value: z.string() }))
        .optional()
        .describe("Custom profile fields (replaces the current list)"),
      account: accountParam,
    },
    async ({ account, avatar_path, header_path, fields, ...rest }) =>
      run(async () => {
        const { client } = resolver.resolveClient(account);

        const body: Record<string, unknown> = Object.fromEntries(
          Object.entries(rest).filter(([, v]) => v !== undefined),
        );
        if (fields) body.fields_attributes = fields;

        // Images have to be sent as multipart form data, so they go in a separate request.
        const form = new FormData();
        if (avatar_path) form.set("avatar", new Blob([await readFile(avatar_path)]), basename(avatar_path));
        if (header_path) form.set("header", new Blob([await readFile(header_path)]), basename(header_path));
        const hasImages = Boolean(avatar_path || header_path);

        if (!hasImages && Object.keys(body).length === 0) {
          throw new Error("Nothing to update: provide at least one profile field.");
        }

        let result: unknown;
        if (Object.keys(body).length > 0) result = await client.patch("/api/v1/profile", body);
        if (hasImages) result = await client.patchForm("/api/v1/profile", form);
        return result;
      }),
  );

  server.tool(
    "mastodon_delete_profile_avatar",
    "Remove the authenticated user's avatar (Mastodon 4.6+).",
    {
      account: accountParam,
    },
    async ({ account }) => run(() => resolver.resolveClient(account).client.delete("/api/v1/profile/avatar")),
  );

  server.tool(
    "mastodon_delete_profile_header",
    "Remove the authenticated user's header image (Mastodon 4.6+).",
    {
      account: accountParam,
    },
    async ({ account }) => run(() => resolver.resolveClient(account).client.delete("/api/v1/profile/header")),
  );

  server.tool(
    "mastodon_get_endorsements",
    "List accounts featured on a profile. Without `account_id`, lists the accounts the authenticated user features; with it, lists those featured by that account (Mastodon 4.4+).",
    {
      account_id: z.string().optional().describe("ID of the account whose featured accounts to list"),
      max_id: z.string().optional().describe("Return results older than this ID"),
      since_id: z.string().optional().describe("Return results newer than this ID"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 80)"),
      account: accountParam,
    },
    async (params) =>
      run(() => {
        const { client } = resolver.resolveClient(params.account);
        const path = params.account_id
          ? `/api/v1/accounts/${params.account_id}/endorsements`
          : "/api/v1/endorsements";
        return client.get(path, { max_id: params.max_id, since_id: params.since_id, limit: params.limit });
      }),
  );

  server.tool(
    "mastodon_endorse_account",
    "Feature an account on the authenticated user's profile (Mastodon 4.4+). Returns the relationship.",
    {
      id: z.string().describe("The ID of the account to feature"),
      account: accountParam,
    },
    async ({ id, account }) =>
      run(() => resolver.resolveClient(account).client.post(`/api/v1/accounts/${id}/endorse`)),
  );

  server.tool(
    "mastodon_unendorse_account",
    "Stop featuring an account on the authenticated user's profile (Mastodon 4.4+). Returns the relationship.",
    {
      id: z.string().describe("The ID of the account to stop featuring"),
      account: accountParam,
    },
    async ({ id, account }) =>
      run(() => resolver.resolveClient(account).client.post(`/api/v1/accounts/${id}/unendorse`)),
  );

  server.tool(
    "mastodon_get_featured_tags",
    "List the hashtags the authenticated user features on their profile.",
    {
      account: accountParam,
    },
    async ({ account }) => run(() => resolver.resolveClient(account).client.get("/api/v1/featured_tags")),
  );

  server.tool(
    "mastodon_feature_tag",
    "Feature a hashtag on the authenticated user's profile (Mastodon 4.4+).",
    {
      name: z.string().describe("The hashtag (without the # symbol)"),
      account: accountParam,
    },
    async ({ name, account }) =>
      run(() => resolver.resolveClient(account).client.post(`/api/v1/tags/${encodeURIComponent(name)}/feature`)),
  );

  server.tool(
    "mastodon_unfeature_tag",
    "Stop featuring a hashtag on the authenticated user's profile (Mastodon 4.4+).",
    {
      name: z.string().describe("The hashtag (without the # symbol)"),
      account: accountParam,
    },
    async ({ name, account }) =>
      run(() => resolver.resolveClient(account).client.post(`/api/v1/tags/${encodeURIComponent(name)}/unfeature`)),
  );
}
