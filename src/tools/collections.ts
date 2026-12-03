/**
 * Collection tools (Mastodon 4.6+): public, curated lists of accounts.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";
import { run } from "../lib/tool-result.js";

const accountParam = z.string().optional().describe("Account handle (username@instance)");

export function registerCollectionTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_account_collections",
    "List the collections created by an account (Mastodon 4.6+). Only discoverable collections are returned for other people's accounts.",
    {
      account_id: z.string().describe("The ID of the account whose collections to list"),
      limit: z.number().optional().describe("Maximum number of results (default 40, max 100)"),
      offset: z.number().optional().describe("Number of collections to skip, for pagination"),
      account: accountParam,
    },
    async (params) =>
      run(() => {
        const { client } = resolver.resolveClient(params.account);
        return client.get(`/api/v1/accounts/${params.account_id}/collections`, {
          limit: params.limit,
          offset: params.offset,
        });
      }),
  );

  server.tool(
    "mastodon_get_account_in_collections",
    "List the collections an account is featured in (Mastodon 4.6+).",
    {
      account_id: z.string().describe("The ID of the account"),
      limit: z.number().optional().describe("Maximum number of results (default 40)"),
      offset: z.number().optional().describe("Number of collections to skip, for pagination"),
      account: accountParam,
    },
    async (params) =>
      run(() => {
        const { client } = resolver.resolveClient(params.account);
        return client.get(`/api/v1/accounts/${params.account_id}/in_collections`, {
          limit: params.limit,
          offset: params.offset,
        });
      }),
  );

  server.tool(
    "mastodon_get_collection",
    "Get a collection, including its items and the accounts in it (Mastodon 4.6+).",
    {
      id: z.string().describe("The collection ID"),
      account: accountParam,
    },
    async ({ id, account }) =>
      run(() => resolver.resolveClient(account).client.get(`/api/v1/collections/${id}`)),
  );

  server.tool(
    "mastodon_create_collection",
    "Create a collection: a public, curated list of accounts (Mastodon 4.6+). Limits are in the instance configuration.",
    {
      name: z.string().describe("Name of the collection"),
      description: z.string().optional().describe("Description of the collection"),
      language: z.string().optional().describe("ISO 639 language code"),
      sensitive: z.boolean().optional().describe("Mark the collection as sensitive"),
      discoverable: z.boolean().optional().describe("Whether the collection can be discovered by others"),
      tag_name: z.string().optional().describe("Topic hashtag for the collection (without the # symbol)"),
      account_ids: z.array(z.string()).optional().describe("IDs of accounts to add to the collection"),
      account: accountParam,
    },
    async ({ account, ...body }) =>
      run(() => resolver.resolveClient(account).client.post("/api/v1/collections", definedOnly(body))),
  );

  server.tool(
    "mastodon_update_collection",
    "Update a collection's details (Mastodon 4.6+).",
    {
      id: z.string().describe("The collection ID"),
      name: z.string().optional().describe("New name"),
      description: z.string().optional().describe("New description"),
      language: z.string().optional().describe("ISO 639 language code"),
      sensitive: z.boolean().optional().describe("Mark the collection as sensitive"),
      discoverable: z.boolean().optional().describe("Whether the collection can be discovered by others"),
      tag_name: z.string().optional().describe("Topic hashtag for the collection (without the # symbol)"),
      account: accountParam,
    },
    async ({ id, account, ...body }) =>
      run(() => resolver.resolveClient(account).client.patch(`/api/v1/collections/${id}`, definedOnly(body))),
  );

  server.tool(
    "mastodon_delete_collection",
    "Delete a collection (Mastodon 4.6+).",
    {
      id: z.string().describe("The collection ID"),
      account: accountParam,
    },
    async ({ id, account }) =>
      run(async () => {
        await resolver.resolveClient(account).client.delete(`/api/v1/collections/${id}`);
        return `Collection ${id} deleted.`;
      }),
  );

  server.tool(
    "mastodon_add_collection_item",
    "Add an account to one of your collections (Mastodon 4.6+). Returns the collection item, whose ID is needed to remove it again.",
    {
      collection_id: z.string().describe("The collection ID"),
      account_id: z.string().describe("The ID of the account to add"),
      account: accountParam,
    },
    async (params) =>
      run(() =>
        resolver
          .resolveClient(params.account)
          .client.post(`/api/v1/collections/${params.collection_id}/items`, { account_id: params.account_id }),
      ),
  );

  server.tool(
    "mastodon_remove_collection_item",
    "Remove an item from one of your collections (Mastodon 4.6+).",
    {
      collection_id: z.string().describe("The collection ID"),
      item_id: z.string().describe("The collection item ID (not the account ID), as returned by mastodon_get_collection"),
      account: accountParam,
    },
    async (params) =>
      run(async () => {
        await resolver
          .resolveClient(params.account)
          .client.delete(`/api/v1/collections/${params.collection_id}/items/${params.item_id}`);
        return `Item ${params.item_id} removed from collection ${params.collection_id}.`;
      }),
  );

  server.tool(
    "mastodon_revoke_collection_item",
    "Remove yourself from someone else's collection by revoking your inclusion (Mastodon 4.6+).",
    {
      collection_id: z.string().describe("The collection ID"),
      item_id: z.string().describe("The ID of the collection item that features your account"),
      account: accountParam,
    },
    async (params) =>
      run(async () => {
        await resolver
          .resolveClient(params.account)
          .client.post(`/api/v1/collections/${params.collection_id}/items/${params.item_id}/revoke`);
        return `Inclusion in collection ${params.collection_id} revoked.`;
      }),
  );
}

function definedOnly(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined));
}
