## 1. Project Setup

- [ ] 1.1 Initialize Node.js project with TypeScript (`package.json`, `tsconfig.json`)
- [ ] 1.2 Add dependencies: `@modelcontextprotocol/sdk`, `undici` (HTTP client), `open` (browser launch for OAuth)
- [ ] 1.3 Create project directory structure (`src/`, `src/tools/`, `src/auth/`, `src/lib/`)
- [ ] 1.4 Configure build scripts and entry point (`src/index.ts`)

## 2. MCP Server Core & Transport

- [ ] 2.1 Create MCP server with stdio transport support
- [ ] 2.2 Add HTTP streaming transport support with configurable port
- [ ] 2.3 Add CLI argument parsing for transport selection (`--transport`, `--port`)
- [ ] 2.4 Write server instructions text describing capabilities and multi-account usage
- [ ] 2.5 Register the instructions in the MCP server initialization

## 3. Account Management & OAuth

- [ ] 3.1 Create Mastodon API client wrapper (`src/lib/mastodon-client.ts`) with typed HTTP methods
- [ ] 3.2 Implement credential storage module (`src/auth/store.ts`) — encrypted JSON file at `~/.mastodon-mcp/accounts.json`
- [ ] 3.3 Implement OAuth flow: app registration on instance (`POST /api/v1/apps`)
- [ ] 3.4 Implement OAuth flow: authorization URL generation and local redirect server
- [ ] 3.5 Implement OAuth flow: OOB code entry via `mastodon_complete_auth` tool
- [ ] 3.6 Implement OAuth flow: token exchange (`POST /oauth/token`)
- [ ] 3.7 Implement `mastodon_add_account` tool
- [ ] 3.8 Implement `mastodon_complete_auth` tool (for OOB flow)
- [ ] 3.9 Implement `mastodon_list_accounts` tool
- [ ] 3.10 Implement `mastodon_remove_account` tool (with token revocation)

## 4. Account Disambiguation

- [ ] 4.1 Create account resolver module (`src/lib/account-resolver.ts`) — handles auto-selection, disambiguation errors, and validation
- [ ] 4.2 Integrate account resolver into all tool handlers as shared middleware

## 5. Status Tools

- [ ] 5.1 Implement `mastodon_create_status` (with visibility, media_ids, in_reply_to_id, scheduled_at support)
- [ ] 5.2 Implement `mastodon_get_status`
- [ ] 5.3 Implement `mastodon_delete_status`
- [ ] 5.4 Implement `mastodon_edit_status`
- [ ] 5.5 Implement `mastodon_boost_status` and `mastodon_unboost_status`
- [ ] 5.6 Implement `mastodon_favourite_status` and `mastodon_unfavourite_status`
- [ ] 5.7 Implement `mastodon_bookmark_status` and `mastodon_unbookmark_status`
- [ ] 5.8 Implement `mastodon_get_status_context`
- [ ] 5.9 Implement `mastodon_list_scheduled_statuses` and `mastodon_cancel_scheduled_status`

## 6. Timeline Tools

- [ ] 6.1 Implement `mastodon_get_timeline_home` (with pagination params)
- [ ] 6.2 Implement `mastodon_get_timeline_public` (with `local` flag)
- [ ] 6.3 Implement `mastodon_get_timeline_hashtag`
- [ ] 6.4 Implement `mastodon_get_timeline_list`

## 7. Account Tools

- [ ] 7.1 Implement `mastodon_get_own_account`
- [ ] 7.2 Implement `mastodon_get_account` and `mastodon_lookup_account`
- [ ] 7.3 Implement `mastodon_get_account_statuses`
- [ ] 7.4 Implement `mastodon_follow_account` and `mastodon_unfollow_account`
- [ ] 7.5 Implement `mastodon_mute_account` and `mastodon_unmute_account`
- [ ] 7.6 Implement `mastodon_block_account` and `mastodon_unblock_account`
- [ ] 7.7 Implement `mastodon_get_relationships`
- [ ] 7.8 Implement `mastodon_get_followers` and `mastodon_get_following`

## 8. Search Tools

- [ ] 8.1 Implement `mastodon_search` (with type filter, limit, account_id scope)

## 9. Notification Tools

- [ ] 9.1 Implement `mastodon_get_notifications` (with type filtering and pagination)
- [ ] 9.2 Implement `mastodon_get_notification`
- [ ] 9.3 Implement `mastodon_dismiss_notification` and `mastodon_clear_notifications`

## 10. Media Tools

- [ ] 10.1 Implement `mastodon_upload_media` (with file path and alt text)
- [ ] 10.2 Implement `mastodon_update_media`
- [ ] 10.3 Implement `mastodon_get_media`

## 11. Instance Tools

- [ ] 11.1 Implement `mastodon_get_instance`
- [ ] 11.2 Implement `mastodon_get_trending_tags` and `mastodon_get_trending_statuses`
- [ ] 11.3 Implement `mastodon_get_custom_emojis`
- [ ] 11.4 Implement `mastodon_get_announcements`
- [ ] 11.5 Implement `mastodon_get_directory`

## 12. Conversation Tools

- [ ] 12.1 Implement `mastodon_get_conversations`
- [ ] 12.2 Implement `mastodon_delete_conversation`
- [ ] 12.3 Implement `mastodon_mark_conversation_read`

## 13. List Tools

- [ ] 13.1 Implement `mastodon_get_lists` and `mastodon_get_list`
- [ ] 13.2 Implement `mastodon_create_list`, `mastodon_update_list`, `mastodon_delete_list`
- [ ] 13.3 Implement `mastodon_get_list_accounts`, `mastodon_add_list_accounts`, `mastodon_remove_list_accounts`

## 14. Filter Tools

- [ ] 14.1 Implement `mastodon_get_filters` and `mastodon_get_filter`
- [ ] 14.2 Implement `mastodon_create_filter`, `mastodon_update_filter`, `mastodon_delete_filter`

## 15. Testing & Documentation

- [ ] 15.1 Add integration tests for OAuth flow with mock Mastodon server
- [ ] 15.2 Add unit tests for account resolver disambiguation logic
- [ ] 15.3 Add unit tests for credential storage encryption/decryption
- [ ] 15.4 Write README with setup instructions, configuration, and usage examples
- [ ] 15.5 Add MCP client configuration examples (Claude Code `settings.json`, etc.)
