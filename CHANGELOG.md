# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
