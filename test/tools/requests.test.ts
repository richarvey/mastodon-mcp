/**
 * Every tool that maps onto one Mastodon API call, checked against the exact
 * request it should send: method, path, query string and JSON body.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { RecordedRequest, TOKEN, call, connect, json, mockFetch, storeWith } from "../helpers.js";

type Query = Record<string, string | string[]>;
interface Case {
  tool: string;
  args?: Record<string, unknown>;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  query?: Query;
  body?: unknown;
}

// A notification group identifier, as Mastodon returns it.
const GROUP = "favourite-1-2";

const cases: Case[] = [
  // --- statuses
  {
    tool: "mastodon_create_status",
    args: {
      status: "hello",
      media_ids: ["1"],
      in_reply_to_id: "2",
      quoted_status_id: "9",
      quote_approval_policy: "followers",
      sensitive: true,
      spoiler_text: "cw",
      visibility: "unlisted",
      language: "en",
    },
    method: "POST",
    path: "/api/v1/statuses",
    body: {
      status: "hello",
      media_ids: ["1"],
      in_reply_to_id: "2",
      quoted_status_id: "9",
      quote_approval_policy: "followers",
      sensitive: true,
      spoiler_text: "cw",
      visibility: "unlisted",
      language: "en",
    },
  },
  { tool: "mastodon_get_status", args: { id: "1" }, method: "GET", path: "/api/v1/statuses/1" },
  { tool: "mastodon_delete_status", args: { id: "1" }, method: "DELETE", path: "/api/v1/statuses/1" },
  {
    tool: "mastodon_edit_status",
    args: { id: "1", status: "edited", quote_approval_policy: "nobody" },
    method: "PUT",
    path: "/api/v1/statuses/1",
    body: { status: "edited", quote_approval_policy: "nobody" },
  },
  { tool: "mastodon_boost_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/reblog" },
  { tool: "mastodon_unboost_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/unreblog" },
  { tool: "mastodon_favourite_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/favourite" },
  { tool: "mastodon_unfavourite_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/unfavourite" },
  { tool: "mastodon_bookmark_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/bookmark" },
  { tool: "mastodon_unbookmark_status", args: { id: "1" }, method: "POST", path: "/api/v1/statuses/1/unbookmark" },
  { tool: "mastodon_get_status_context", args: { id: "1" }, method: "GET", path: "/api/v1/statuses/1/context" },
  { tool: "mastodon_list_scheduled_statuses", method: "GET", path: "/api/v1/scheduled_statuses" },
  { tool: "mastodon_cancel_scheduled_status", args: { id: "4" }, method: "DELETE", path: "/api/v1/scheduled_statuses/4" },
  {
    tool: "mastodon_get_status_quotes",
    args: { id: "1", limit: 5, max_id: "9" },
    method: "GET",
    path: "/api/v1/statuses/1/quotes",
    query: { limit: "5", max_id: "9" },
  },
  {
    tool: "mastodon_revoke_status_quote",
    args: { id: "1", quoting_status_id: "7" },
    method: "POST",
    path: "/api/v1/statuses/1/quotes/7/revoke",
  },
  {
    tool: "mastodon_set_status_quote_policy",
    args: { id: "1", quote_approval_policy: "public" },
    method: "PUT",
    path: "/api/v1/statuses/1/interaction_policy",
    body: { quote_approval_policy: "public" },
  },

  // --- timelines
  {
    tool: "mastodon_get_timeline_home",
    args: { exclude_direct: true, exclude_reblogs: true, exclude_quotes: false, exclude_replies: true, limit: 5, max_id: "9" },
    method: "GET",
    path: "/api/v1/timelines/home",
    query: {
      exclude_direct: "true",
      exclude_reblogs: "true",
      exclude_quotes: "false",
      exclude_replies: "true",
      limit: "5",
      max_id: "9",
    },
  },
  {
    tool: "mastodon_get_timeline_public",
    args: { local: true, only_media: true, limit: 3 },
    method: "GET",
    path: "/api/v1/timelines/public",
    query: { local: "true", only_media: "true", limit: "3" },
  },
  {
    tool: "mastodon_get_timeline_hashtag",
    args: { hashtag: "café", local: true },
    method: "GET",
    path: "/api/v1/timelines/tag/caf%C3%A9",
    query: { local: "true" },
  },
  {
    tool: "mastodon_get_timeline_list",
    args: { list_id: "3", since_id: "8" },
    method: "GET",
    path: "/api/v1/timelines/list/3",
    query: { since_id: "8" },
  },

  // --- accounts
  { tool: "mastodon_get_own_account", method: "GET", path: "/api/v1/accounts/verify_credentials" },
  { tool: "mastodon_get_account", args: { id: "5" }, method: "GET", path: "/api/v1/accounts/5" },
  {
    tool: "mastodon_lookup_account",
    args: { acct: "alice@other.example" },
    method: "GET",
    path: "/api/v1/accounts/lookup",
    query: { acct: "alice@other.example" },
  },
  {
    tool: "mastodon_get_account_statuses",
    args: { id: "5", exclude_direct: true, exclude_replies: true, pinned: false, limit: 2 },
    method: "GET",
    path: "/api/v1/accounts/5/statuses",
    query: { exclude_direct: "true", exclude_replies: "true", pinned: "false", limit: "2" },
  },
  {
    tool: "mastodon_follow_account",
    args: { id: "5", reblogs: false, notify: true },
    method: "POST",
    path: "/api/v1/accounts/5/follow",
    body: { reblogs: false, notify: true },
  },
  { tool: "mastodon_unfollow_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/unfollow" },
  {
    tool: "mastodon_mute_account",
    args: { id: "5", notifications: false, duration: 3600 },
    method: "POST",
    path: "/api/v1/accounts/5/mute",
    body: { notifications: false, duration: 3600 },
  },
  { tool: "mastodon_unmute_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/unmute" },
  { tool: "mastodon_block_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/block" },
  { tool: "mastodon_unblock_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/unblock" },
  {
    tool: "mastodon_get_relationships",
    args: { ids: ["5", "6"] },
    method: "GET",
    path: "/api/v1/accounts/relationships",
    query: { id: ["5", "6"] },
  },
  {
    tool: "mastodon_get_followers",
    args: { id: "5", limit: 10 },
    method: "GET",
    path: "/api/v1/accounts/5/followers",
    query: { limit: "10" },
  },
  {
    tool: "mastodon_get_following",
    args: { id: "5", max_id: "3" },
    method: "GET",
    path: "/api/v1/accounts/5/following",
    query: { max_id: "3" },
  },

  // --- profile
  { tool: "mastodon_get_profile", method: "GET", path: "/api/v1/profile" },
  { tool: "mastodon_delete_profile_avatar", method: "DELETE", path: "/api/v1/profile/avatar" },
  { tool: "mastodon_delete_profile_header", method: "DELETE", path: "/api/v1/profile/header" },
  { tool: "mastodon_get_endorsements", method: "GET", path: "/api/v1/endorsements" },
  { tool: "mastodon_endorse_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/endorse" },
  { tool: "mastodon_unendorse_account", args: { id: "5" }, method: "POST", path: "/api/v1/accounts/5/unendorse" },
  { tool: "mastodon_get_featured_tags", method: "GET", path: "/api/v1/featured_tags" },
  { tool: "mastodon_feature_tag", args: { name: "rust" }, method: "POST", path: "/api/v1/tags/rust/feature" },
  { tool: "mastodon_unfeature_tag", args: { name: "rust" }, method: "POST", path: "/api/v1/tags/rust/unfeature" },

  // --- search
  {
    tool: "mastodon_search",
    args: { q: "cats & dogs", type: "statuses", resolve: true, limit: 5, offset: 10 },
    method: "GET",
    path: "/api/v2/search",
    query: { q: "cats & dogs", type: "statuses", resolve: "true", limit: "5", offset: "10" },
  },

  // --- notifications
  {
    tool: "mastodon_get_notifications",
    args: { types: ["mention", "quote"], exclude_types: ["follow"], include_filtered: true, limit: 3 },
    method: "GET",
    path: "/api/v1/notifications",
    query: { types: ["mention", "quote"], exclude_types: ["follow"], include_filtered: "true", limit: "3" },
  },
  { tool: "mastodon_get_notification", args: { id: "8" }, method: "GET", path: "/api/v1/notifications/8" },
  { tool: "mastodon_dismiss_notification", args: { id: "8" }, method: "POST", path: "/api/v1/notifications/8/dismiss" },
  { tool: "mastodon_clear_notifications", method: "POST", path: "/api/v1/notifications/clear" },
  {
    tool: "mastodon_get_grouped_notifications",
    args: { grouped_types: ["favourite", "reblog"], expand_accounts: "partial_avatars", limit: 2 },
    method: "GET",
    path: "/api/v2/notifications",
    query: { grouped_types: ["favourite", "reblog"], expand_accounts: "partial_avatars", limit: "2" },
  },
  {
    tool: "mastodon_get_notification_group",
    args: { group_key: GROUP },
    method: "GET",
    path: "/api/v2/notifications/favourite-1-2",
  },
  {
    tool: "mastodon_get_notification_group_accounts",
    args: { group_key: GROUP, limit: 2 },
    method: "GET",
    path: "/api/v2/notifications/favourite-1-2/accounts",
    query: { limit: "2" },
  },
  {
    tool: "mastodon_dismiss_notification_group",
    args: { group_key: GROUP },
    method: "POST",
    path: "/api/v2/notifications/favourite-1-2/dismiss",
  },
  {
    tool: "mastodon_get_unread_notification_count",
    args: { limit: 500, types: ["mention"] },
    method: "GET",
    path: "/api/v2/notifications/unread_count",
    query: { limit: "500", types: ["mention"] },
  },

  // --- media
  {
    tool: "mastodon_update_media",
    args: { id: "4", description: "alt", focus: "0.1,-0.2" },
    method: "PUT",
    path: "/api/v1/media/4",
    body: { description: "alt", focus: "0.1,-0.2" },
  },
  { tool: "mastodon_get_media", args: { id: "4" }, method: "GET", path: "/api/v1/media/4" },
  { tool: "mastodon_delete_media", args: { id: "4" }, method: "DELETE", path: "/api/v1/media/4" },

  // --- instance
  { tool: "mastodon_get_instance", method: "GET", path: "/api/v2/instance" },
  {
    tool: "mastodon_get_trending_tags",
    args: { limit: 5, offset: 5 },
    method: "GET",
    path: "/api/v1/trends/tags",
    query: { limit: "5", offset: "5" },
  },
  { tool: "mastodon_get_trending_statuses", method: "GET", path: "/api/v1/trends/statuses" },
  { tool: "mastodon_get_custom_emojis", method: "GET", path: "/api/v1/custom_emojis" },
  {
    tool: "mastodon_get_announcements",
    args: { with_dismissed: true },
    method: "GET",
    path: "/api/v1/announcements",
    query: { with_dismissed: "true" },
  },
  {
    tool: "mastodon_get_directory",
    args: { order: "new", local: true, limit: 10 },
    method: "GET",
    path: "/api/v1/directory",
    query: { order: "new", local: "true", limit: "10" },
  },

  // --- conversations
  {
    tool: "mastodon_get_conversations",
    args: { limit: 5 },
    method: "GET",
    path: "/api/v1/conversations",
    query: { limit: "5" },
  },
  { tool: "mastodon_delete_conversation", args: { id: "6" }, method: "DELETE", path: "/api/v1/conversations/6" },
  { tool: "mastodon_mark_conversation_read", args: { id: "6" }, method: "POST", path: "/api/v1/conversations/6/read" },

  // --- lists
  { tool: "mastodon_get_lists", method: "GET", path: "/api/v1/lists" },
  { tool: "mastodon_get_list", args: { id: "3" }, method: "GET", path: "/api/v1/lists/3" },
  {
    tool: "mastodon_create_list",
    args: { title: "Friends", replies_policy: "list" },
    method: "POST",
    path: "/api/v1/lists",
    body: { title: "Friends", replies_policy: "list" },
  },
  {
    tool: "mastodon_update_list",
    args: { id: "3", title: "Close friends" },
    method: "PUT",
    path: "/api/v1/lists/3",
    body: { title: "Close friends" },
  },
  { tool: "mastodon_delete_list", args: { id: "3" }, method: "DELETE", path: "/api/v1/lists/3" },
  {
    tool: "mastodon_get_list_accounts",
    args: { id: "3", limit: 10 },
    method: "GET",
    path: "/api/v1/lists/3/accounts",
    query: { limit: "10" },
  },
  {
    tool: "mastodon_add_list_accounts",
    args: { id: "3", account_ids: ["5", "6"] },
    method: "POST",
    path: "/api/v1/lists/3/accounts",
    body: { account_ids: ["5", "6"] },
  },
  {
    tool: "mastodon_remove_list_accounts",
    args: { id: "3", account_ids: ["5", "6"] },
    method: "DELETE",
    path: "/api/v1/lists/3/accounts",
    query: { account_ids: ["5", "6"] },
  },

  // --- filters
  { tool: "mastodon_get_filters", method: "GET", path: "/api/v2/filters" },
  { tool: "mastodon_get_filter", args: { id: "2" }, method: "GET", path: "/api/v2/filters/2" },
  {
    tool: "mastodon_create_filter",
    args: {
      title: "Spoilers",
      context: ["home", "public"],
      filter_action: "blur",
      expires_in: 3600,
      keywords: [{ keyword: "finale", whole_word: true }, { keyword: "ending" }],
    },
    method: "POST",
    path: "/api/v2/filters",
    body: {
      title: "Spoilers",
      context: ["home", "public"],
      filter_action: "blur",
      expires_in: 3600,
      keywords_attributes: [
        { keyword: "finale", whole_word: true },
        { keyword: "ending", whole_word: false },
      ],
    },
  },
  {
    tool: "mastodon_update_filter",
    args: { id: "2", title: "Spoilers!", filter_action: "hide" },
    method: "PUT",
    path: "/api/v2/filters/2",
    body: { title: "Spoilers!", filter_action: "hide" },
  },
  { tool: "mastodon_delete_filter", args: { id: "2" }, method: "DELETE", path: "/api/v2/filters/2" },

  // --- collections
  {
    tool: "mastodon_get_account_collections",
    args: { account_id: "5", limit: 10, offset: 10 },
    method: "GET",
    path: "/api/v1/accounts/5/collections",
    query: { limit: "10", offset: "10" },
  },
  {
    tool: "mastodon_get_account_in_collections",
    args: { account_id: "5" },
    method: "GET",
    path: "/api/v1/accounts/5/in_collections",
  },
  { tool: "mastodon_get_collection", args: { id: "3" }, method: "GET", path: "/api/v1/collections/3" },
  {
    tool: "mastodon_create_collection",
    args: { name: "Rustaceans", tag_name: "rust", discoverable: true, sensitive: false, account_ids: ["5", "6"] },
    method: "POST",
    path: "/api/v1/collections",
    body: { name: "Rustaceans", tag_name: "rust", discoverable: true, sensitive: false, account_ids: ["5", "6"] },
  },
  {
    tool: "mastodon_update_collection",
    args: { id: "3", description: "new" },
    method: "PATCH",
    path: "/api/v1/collections/3",
    body: { description: "new" },
  },
  { tool: "mastodon_delete_collection", args: { id: "3" }, method: "DELETE", path: "/api/v1/collections/3" },
  {
    tool: "mastodon_add_collection_item",
    args: { collection_id: "3", account_id: "5" },
    method: "POST",
    path: "/api/v1/collections/3/items",
    body: { account_id: "5" },
  },
  {
    tool: "mastodon_remove_collection_item",
    args: { collection_id: "3", item_id: "11" },
    method: "DELETE",
    path: "/api/v1/collections/3/items/11",
  },
  {
    tool: "mastodon_revoke_collection_item",
    args: { collection_id: "3", item_id: "11" },
    method: "POST",
    path: "/api/v1/collections/3/items/11/revoke",
  },

  // --- annual reports
  {
    tool: "mastodon_get_annual_report_state",
    args: { year: 2026 },
    method: "GET",
    path: "/api/v1/annual_reports/2026/state",
  },
  {
    tool: "mastodon_generate_annual_report",
    args: { year: 2026 },
    method: "POST",
    path: "/api/v1/annual_reports/2026/generate",
  },
  { tool: "mastodon_get_annual_report", args: { year: 2026 }, method: "GET", path: "/api/v1/annual_reports/2026" },
];

/** Tools with their own test file because they do more than one request or touch the disk. */
const testedElsewhere = [
  "mastodon_add_account",
  "mastodon_complete_auth",
  "mastodon_list_accounts",
  "mastodon_remove_account",
  "mastodon_upload_media",
  "mastodon_update_profile",
];

let client: Client;
let requests: RecordedRequest[];

beforeAll(async () => {
  client = await connect(storeWith("ric@mastodon.example"));
});

afterEach(() => vi.unstubAllGlobals());

describe("tool requests", () => {
  it.each(cases)("$tool sends $method $path", async ({ tool, args, method, path, query, body }) => {
    requests = mockFetch();
    const result = await call(client, tool, args);

    expect(result.isError, result.text).toBe(false);
    expect(requests).toHaveLength(1);
    const [req] = requests;
    expect(req.method).toBe(method);
    expect(req.url.origin).toBe("https://mastodon.example");
    expect(req.url.pathname).toBe(path);
    expect(req.query).toEqual(query ?? {});
    expect(req.body).toEqual(body);
    expect(req.headers.Authorization).toBe(`Bearer ${TOKEN}-ric`);
  });

  it.each(cases)("$tool reports an API failure as a tool error", async ({ tool, args }) => {
    requests = mockFetch(() => json({ error: "Something went wrong" }, 500));
    const result = await call(client, tool, args);
    expect(result.isError).toBe(true);
    expect(result.text).toContain("500");
    expect(result.text).toContain("Something went wrong");
  });

  it("covers every tool the server registers", async () => {
    const registered = (await client.listTools()).tools.map((t) => t.name).sort();
    const covered = [...new Set([...cases.map((c) => c.tool), ...testedElsewhere])].sort();
    expect(covered).toEqual(registered);
  });
});
