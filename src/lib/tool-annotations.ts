/**
 * Titles and behaviour hints for every tool, as defined by the MCP spec's
 * tool annotations. Clients use them to label tools and to decide which calls
 * need the user's confirmation, so they must be accurate:
 *
 * - readOnlyHint: only reads; changes nothing on the instance or locally.
 * - destructiveHint (writes only): deletes something, or changes it in a way
 *   the matching opposite tool cannot simply put back (overwriting fields,
 *   blocking, which also removes follows both ways, unfollowing, which may need
 *   a fresh approval to undo). Additive changes and plain toggles are not.
 * - idempotentHint (writes only): calling again with the same arguments has no
 *   further effect.
 * - openWorldHint: talks to a Mastodon instance, whose content and people are
 *   outside this server. Only mastodon_list_accounts stays local.
 *
 * createMastodonServer refuses to register a tool missing from this table.
 */

import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";

export type TitledAnnotations = ToolAnnotations & { title: string };

const read = (title: string): TitledAnnotations => ({ title, readOnlyHint: true, openWorldHint: true });

const write = (title: string, hints: { destructive: boolean; idempotent: boolean }): TitledAnnotations => ({
  title,
  readOnlyHint: false,
  destructiveHint: hints.destructive,
  idempotentHint: hints.idempotent,
  openWorldHint: true,
});

/** Adds something new; calling again adds it again. */
const create = (title: string) => write(title, { destructive: false, idempotent: false });
/** Sets a state that calling again leaves unchanged, and its opposite tool undoes. */
const toggle = (title: string) => write(title, { destructive: false, idempotent: true });
/** Deletes or overwrites; calling again has no further effect. */
const destroy = (title: string) => write(title, { destructive: true, idempotent: true });

export const TOOL_ANNOTATIONS: Record<string, TitledAnnotations> = {
  // Account management: the accounts this server is signed in to
  mastodon_add_account: create("Add a Mastodon account"),
  mastodon_complete_auth: create("Finish adding a Mastodon account"),
  mastodon_list_accounts: { title: "List signed-in accounts", readOnlyHint: true, openWorldHint: false },
  mastodon_remove_account: destroy("Remove a Mastodon account"),

  // Accounts
  mastodon_get_own_account: read("Get my account"),
  mastodon_get_account: read("Get an account"),
  mastodon_lookup_account: read("Look up an account by handle"),
  mastodon_get_account_statuses: read("Get an account's posts"),
  mastodon_get_relationships: read("Get relationships with accounts"),
  mastodon_get_followers: read("Get an account's followers"),
  mastodon_get_following: read("Get who an account follows"),
  mastodon_follow_account: toggle("Follow an account"),
  mastodon_unfollow_account: destroy("Unfollow an account"),
  mastodon_mute_account: toggle("Mute an account"),
  mastodon_unmute_account: toggle("Unmute an account"),
  mastodon_block_account: destroy("Block an account"),
  mastodon_unblock_account: toggle("Unblock an account"),

  // Statuses
  mastodon_create_status: create("Post a status"),
  mastodon_get_status: read("Get a status"),
  mastodon_get_status_context: read("Get a status's thread"),
  mastodon_edit_status: destroy("Edit a status"),
  mastodon_delete_status: destroy("Delete a status"),
  mastodon_boost_status: toggle("Boost a status"),
  mastodon_unboost_status: toggle("Undo a boost"),
  mastodon_favourite_status: toggle("Favourite a status"),
  mastodon_unfavourite_status: toggle("Remove a favourite"),
  mastodon_bookmark_status: toggle("Bookmark a status"),
  mastodon_unbookmark_status: toggle("Remove a bookmark"),
  mastodon_list_scheduled_statuses: read("List scheduled statuses"),
  mastodon_cancel_scheduled_status: destroy("Cancel a scheduled status"),
  mastodon_get_status_quotes: read("Get quotes of my status"),
  mastodon_revoke_status_quote: destroy("Revoke a quote of my status"),
  mastodon_set_status_quote_policy: destroy("Set who can quote a status"),

  // Timelines and search
  mastodon_get_timeline_home: read("Get home timeline"),
  mastodon_get_timeline_public: read("Get public timeline"),
  mastodon_get_timeline_hashtag: read("Get hashtag timeline"),
  mastodon_get_timeline_list: read("Get list timeline"),
  mastodon_search: read("Search Mastodon"),

  // Notifications
  mastodon_get_notifications: read("Get notifications"),
  mastodon_get_notification: read("Get a notification"),
  mastodon_get_grouped_notifications: read("Get grouped notifications"),
  mastodon_get_notification_group: read("Get a notification group"),
  mastodon_get_notification_group_accounts: read("Get accounts in a notification group"),
  mastodon_get_unread_notification_count: read("Count unread notifications"),
  mastodon_dismiss_notification: destroy("Dismiss a notification"),
  mastodon_dismiss_notification_group: destroy("Dismiss a notification group"),
  mastodon_clear_notifications: destroy("Clear all notifications"),

  // Media
  mastodon_upload_media: create("Upload media"),
  mastodon_get_media: read("Get a media attachment"),
  mastodon_update_media: destroy("Update media alt text or focus"),
  mastodon_delete_media: destroy("Delete a media attachment"),

  // Instance
  mastodon_get_instance: read("Get instance information"),
  mastodon_get_trending_tags: read("Get trending hashtags"),
  mastodon_get_trending_statuses: read("Get trending posts"),
  mastodon_get_custom_emojis: read("Get custom emojis"),
  mastodon_get_announcements: read("Get instance announcements"),
  mastodon_get_directory: read("Browse the profile directory"),

  // Conversations (direct messages)
  mastodon_get_conversations: read("Get direct conversations"),
  mastodon_mark_conversation_read: toggle("Mark a conversation as read"),
  mastodon_delete_conversation: destroy("Delete a conversation"),

  // Lists
  mastodon_get_lists: read("Get my lists"),
  mastodon_get_list: read("Get a list"),
  mastodon_get_list_accounts: read("Get accounts in a list"),
  mastodon_create_list: create("Create a list"),
  mastodon_update_list: destroy("Update a list"),
  mastodon_delete_list: destroy("Delete a list"),
  mastodon_add_list_accounts: toggle("Add accounts to a list"),
  mastodon_remove_list_accounts: toggle("Remove accounts from a list"),

  // Filters
  mastodon_get_filters: read("Get content filters"),
  mastodon_get_filter: read("Get a content filter"),
  mastodon_create_filter: create("Create a content filter"),
  mastodon_update_filter: destroy("Update a content filter"),
  mastodon_delete_filter: destroy("Delete a content filter"),

  // Collections
  mastodon_get_account_collections: read("Get an account's collections"),
  mastodon_get_account_in_collections: read("Get collections featuring an account"),
  mastodon_get_collection: read("Get a collection"),
  mastodon_create_collection: create("Create a collection"),
  mastodon_update_collection: destroy("Update a collection"),
  mastodon_delete_collection: destroy("Delete a collection"),
  mastodon_add_collection_item: create("Add an account to a collection"),
  mastodon_remove_collection_item: destroy("Remove an item from a collection"),
  mastodon_revoke_collection_item: destroy("Leave someone else's collection"),

  // Profile
  mastodon_get_profile: read("Get my profile for editing"),
  mastodon_update_profile: destroy("Update my profile"),
  mastodon_delete_profile_avatar: destroy("Remove my avatar"),
  mastodon_delete_profile_header: destroy("Remove my header image"),
  mastodon_get_endorsements: read("Get featured accounts"),
  mastodon_endorse_account: toggle("Feature an account on my profile"),
  mastodon_unendorse_account: toggle("Stop featuring an account"),
  mastodon_get_featured_tags: read("Get featured hashtags"),
  mastodon_feature_tag: toggle("Feature a hashtag on my profile"),
  mastodon_unfeature_tag: toggle("Stop featuring a hashtag"),

  // Annual report (Wrapstodon)
  mastodon_get_annual_report_state: read("Check year-in-review status"),
  mastodon_generate_annual_report: toggle("Generate year-in-review"),
  mastodon_get_annual_report: read("Get year-in-review"),
};
