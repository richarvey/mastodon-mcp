## Why

There is no existing MCP server that provides comprehensive, multi-tenant access to the Mastodon API. Users who manage multiple Mastodon accounts across different instances need a unified tool that lets AI agents interact with all their accounts through a single server, with proper account disambiguation when performing actions.

## What Changes

- Build a new MCP server supporting both stdio and HTTP streaming transports
- Implement tools covering the full Mastodon API surface (accounts, statuses, timelines, notifications, search, media, admin, etc.)
- Add multi-tenant account management: users can connect multiple Mastodon accounts on any instance via OAuth
- Implement account disambiguation: when a user has multiple accounts and issues an action (post, follow, etc.), the server prompts the agent to confirm which account to use
- Provide agent instructions on connection describing available capabilities and multi-account behavior
- Securely store OAuth credentials per account

## Capabilities

### New Capabilities

- `mcp-transport`: MCP server setup with stdio and HTTP streaming transport support, connection lifecycle, and agent instructions on connect
- `account-management`: Multi-tenant OAuth authentication, account registration/removal, credential storage, and account listing
- `account-disambiguation`: Logic for determining which account to use when multiple are registered, including prompting the agent for clarification
- `statuses-tools`: Tools for creating, editing, deleting, boosting, favouriting, bookmarking, and scheduling statuses
- `timeline-tools`: Tools for reading home, public, hashtag, and list timelines
- `account-tools`: Tools for viewing profiles, following/unfollowing, muting, blocking, and managing relationships
- `search-tools`: Tools for searching statuses, accounts, and hashtags
- `notification-tools`: Tools for listing, filtering, and managing notifications
- `media-tools`: Tools for uploading and managing media attachments
- `instance-tools`: Tools for querying instance info, trends, custom emojis, and announcements
- `conversation-tools`: Tools for managing direct message conversations
- `list-tools`: Tools for creating, editing, and managing lists
- `filter-tools`: Tools for creating and managing content filters

### Modified Capabilities

(none - this is a greenfield project)

## Impact

- **New codebase**: Entire MCP server is new; no existing code is modified
- **Dependencies**: MCP SDK (stdio + HTTP streaming), OAuth library, secure credential storage, HTTP client for Mastodon API calls
- **APIs**: Consumes the full Mastodon REST API (https://docs.joinmastodon.org/api/)
- **Systems**: Needs persistent storage for OAuth tokens (local file or keychain)
