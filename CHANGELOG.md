# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2026-12-03

### Added

- MCP tool annotations on all 95 tools: a title, and `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint`, so clients can label tools and decide which calls to confirm. A tool without annotations now fails to register, and tests check read-only tools only make GET requests
- `glama.json`, naming richarvey as maintainer so the [Glama](https://glama.ai/mcp/servers) listing can be claimed
- Listed in the official [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.richarvey/mastodon-mcp`: a `server.json`, the matching `mcpName` in `package.json`, and a release step that publishes the listing with GitHub OIDC

### Changed

- The release workflow skips publishing when the tagged version is already on npm, and uses the Node 24 versions of the checkout and setup-node actions
- Wider npm keywords, and CI, npm, Node, Mastodon, MCP and licence badges in the README

## [1.1.0] - 2026-12-03

Brings the server up to date with Mastodon 5.0.0 (API version 12). All additions are
backwards compatible with older servers, which ignore the new parameters.

### Added

- `mastodon_get_timeline_home`: server-side filters `exclude_direct`, `exclude_reblogs`, `exclude_quotes` and `exclude_replies`
- `mastodon_add_account`: `signup` option to create a new account through the OAuth flow (`prompt=create`), with a warning when the instance is older than Mastodon 5.0
- `mastodon_get_own_account`: `allow_nonfunctional` option to inspect accounts that are pending confirmation or approval

- Quote posts (Mastodon 4.5): `quoted_status_id` and `quote_approval_policy` on `mastodon_create_status`, `quote_approval_policy` on `mastodon_edit_status`, and new tools `mastodon_get_status_quotes`, `mastodon_revoke_status_quote`, `mastodon_set_status_quote_policy`
- Collection tools (Mastodon 4.6): list an account's collections and the collections it is in, get, create, update and delete collections, and add, remove or revoke items
- Grouped notification tools (API v2): `mastodon_get_grouped_notifications`, `mastodon_get_notification_group`, `mastodon_get_notification_group_accounts`, `mastodon_dismiss_notification_group`, `mastodon_get_unread_notification_count`
- Profile tools (Mastodon 4.6): `mastodon_get_profile`, `mastodon_update_profile` (including avatar and header upload), `mastodon_delete_profile_avatar`, `mastodon_delete_profile_header`
- Featured profile content (Mastodon 4.4): `mastodon_get_endorsements`, `mastodon_endorse_account`, `mastodon_unendorse_account`, `mastodon_get_featured_tags`, `mastodon_feature_tag`, `mastodon_unfeature_tag`
- Annual report (Wrapstodon) tools (Mastodon 4.6): `mastodon_get_annual_report_state`, `mastodon_generate_annual_report`, `mastodon_get_annual_report`
- `mastodon_delete_media`, and `delete_media` option on `mastodon_delete_status` (Mastodon 4.4)
- `blur` filter action on `mastodon_create_filter` and `mastodon_update_filter` (Mastodon 4.4)
- `exclude_direct` on `mastodon_get_account_statuses` (Mastodon 4.6)
- `include_filtered` on `mastodon_get_notifications`, and the newer notification types in its description

- MIT `LICENSE` file
- Project logo, and a rewritten README with client setup, example prompts, a full tool reference and security notes
- Published to npm as `@ric_/mastodon-mcp` (the command is still `mastodon-mcp`), with package metadata: `files`, `engines`, `repository`, `publishConfig`, and a `prepublishOnly` build
- Release workflow that publishes to npm from the GitHub mirror with trusted publishing (OIDC) and provenance, when a version tag is pushed

- Test suite: unit and tool tests (Vitest), end-to-end tests over stdio and HTTP, a packaging check, ESLint and type checks
- Forgejo Actions workflows for CI on Node 22 and 24, and for dependency audits and secret scanning

### Changed

- Node.js 22.12 or newer is now required
- The credential file and its directory are created readable by the owner only
- Updated the MCP SDK to 1.32 and replaced the unused Jest setup with Vitest
- `mastodon_complete_auth` verifies credentials with `allow_nonfunctional` and reports when a newly added account is not usable yet
- `mastodon_search` rejects empty queries locally, matching the HTTP 400 returned by Mastodon 5.0

### Fixed

- `types` and `exclude_types` on `mastodon_get_notifications` were sent as `types[0]=…`, which Mastodon ignores; they are now sent as `types[]=…`
- `mastodon_remove_list_accounts` reported success without telling Mastodon which accounts to remove
- `mastodon_get_relationships` sent its account IDs in a form Mastodon ignores
- The HTTP transport reused one server for every session, so a second client could not connect
- API responses with an empty body (for example HTTP 202) no longer fail to parse

## [1.0.0] - Unreleased

### Added

- Initial project setup with TypeScript and MCP SDK
- MCP server core with stdio and HTTP streaming transport support
- CLI argument parsing for transport selection (`--transport`, `--port`, `--passphrase`)
- Server instructions describing capabilities and multi-account usage
- Mastodon API HTTP client wrapper with typed methods
- Encrypted credential storage at `~/.mastodon-mcp/accounts.json` using AES-256-GCM
- OAuth flow: app registration, authorization URL generation, OOB code entry, token exchange
- Account management tools: `mastodon_add_account`, `mastodon_complete_auth`, `mastodon_list_accounts`, `mastodon_remove_account`
- Account disambiguation: auto-selects single account, prompts for multiple accounts
- Status tools: create, get, delete, edit, boost/unboost, favourite/unfavourite, bookmark/unbookmark, context, scheduled statuses
- Timeline tools: home, public, hashtag, list timelines with pagination
- Account tools: profiles, follow/unfollow, mute/unmute, block/unblock, relationships, followers/following
- Search tool with type filtering and pagination
- Notification tools: list, get, dismiss, clear with type filtering
- Media tools: upload, update metadata, get attachments
- Instance tools: instance info, trending tags/statuses, custom emojis, announcements, directory
- Conversation tools: list, delete, mark as read
- List tools: CRUD operations and account management for lists
- Filter tools: CRUD operations for content filters (v2 API)
- README with setup instructions, configuration examples, and full tool reference
