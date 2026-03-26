## Context

This is a greenfield MCP server project. No existing code exists. The server must provide AI agents with comprehensive access to the Mastodon API across multiple user accounts on any Mastodon-compatible instance. It supports both stdio (for local CLI tools like Claude Code) and HTTP streaming (for web-based MCP clients).

The Mastodon API is a RESTful API with OAuth 2.0 authentication. Each Mastodon instance runs independently, so the server must handle per-instance app registration and per-account OAuth tokens.

## Goals / Non-Goals

**Goals:**
- Full coverage of the Mastodon REST API as MCP tools
- Multi-tenant: support multiple accounts across multiple instances simultaneously
- Dual transport: stdio and HTTP streaming
- Secure credential storage for OAuth tokens
- Account disambiguation when a user has multiple accounts
- Agent instructions provided on connection describing capabilities and multi-account behavior
- Clean, typed API with good error messages

**Non-Goals:**
- Mastodon streaming/WebSocket API (real-time event streams) - out of scope for initial release
- Admin API endpoints - these require special privileges and are rarely needed by end users
- Acting as a Mastodon client UI - this is an MCP server for AI agents only
- Federation or ActivityPub protocol-level operations
- Rate limit management beyond surfacing errors - the Mastodon API returns 429s and the server will pass these through

## Decisions

### 1. Language and Runtime: TypeScript on Node.js

**Rationale:** The MCP SDK has first-class TypeScript support with `@modelcontextprotocol/sdk`. TypeScript provides type safety for the large API surface. Node.js handles async I/O well for proxying HTTP requests to Mastodon instances.

**Alternatives considered:**
- Python: Good MCP SDK support, but weaker typing for this scale of API surface
- Go/Rust: No official MCP SDK; would require building transport layer from scratch

### 2. Transport: stdio + Streamable HTTP via MCP SDK

**Rationale:** The MCP SDK natively supports both stdio and streamable HTTP transports. stdio is the standard for local tools (Claude Code, etc.). HTTP streaming enables remote/web clients. Both transports share the same tool handlers.

### 3. OAuth Flow: Per-Instance App Registration + Authorization Code Grant

**Rationale:** Each Mastodon instance is independent. The server must:
1. Register an app on the target instance (via `POST /api/v1/apps`)
2. Direct the user to the instance's authorization page
3. Receive the authorization code (via local redirect server or out-of-band)
4. Exchange the code for an access token

App registrations and tokens are stored locally per instance+account.

**Alternatives considered:**
- Pre-registered app on a central server: Would require running infrastructure and limits to known instances
- Client credentials grant: Doesn't provide user-level access

### 4. Credential Storage: Encrypted JSON File

**Rationale:** Store credentials in `~/.mastodon-mcp/accounts.json` with file-level encryption using a user-provided passphrase or OS keychain integration where available. This keeps the server self-contained without external dependencies.

**Alternatives considered:**
- OS keychain only: Not portable across operating systems, complex API differences
- Plain text config: Insecure for OAuth tokens
- Database: Over-engineered for a local tool

### 5. Account Disambiguation: Tool-Level Account Parameter with Agent Prompting

**Rationale:** Every tool that performs an action (post, follow, boost, etc.) accepts an optional `account` parameter (format: `username@instance`). When omitted and multiple accounts are registered, the server returns an error listing available accounts and asking the agent to specify one. Read-only tools (timelines, search) also accept the parameter but default to the first registered account if only one exists.

**Alternatives considered:**
- Session-level "active account" concept: Fragile in multi-turn conversations where the user switches context
- Always require account parameter: Too verbose when users have only one account

### 6. Tool Organization: One Tool Per API Action, Grouped by Resource

**Rationale:** Each Mastodon API endpoint maps to one MCP tool (e.g., `mastodon_create_status`, `mastodon_get_timeline_home`). Tools are prefixed with `mastodon_` for namespacing. This provides clear, discoverable, fine-grained access.

**Alternatives considered:**
- Single "mastodon" tool with sub-commands: Loses MCP tool discoverability and schema validation
- Grouped tools (e.g., one "statuses" tool): Complicates input schemas and makes documentation harder

### 7. Agent Instructions: Server Instructions via MCP Protocol

**Rationale:** Use the MCP server's `instructions` field (provided during initialization) to give the agent context about available tools, multi-account behavior, and account disambiguation rules. This is the standard MCP mechanism for server-to-agent guidance.

## Risks / Trade-offs

- **Large tool surface area** -> Start with the most commonly used endpoints (statuses, timelines, accounts, search, notifications) and add remaining tools incrementally. The architecture supports easy addition of new tools.
- **Instance API version differences** -> Target Mastodon API v1/v2 as documented at docs.joinmastodon.org. Forks (Pleroma, Akkoma, GoToSocial) may have partial compatibility. Document known incompatibilities but don't try to abstract over them.
- **OAuth redirect in headless environments** -> Support both localhost redirect (for environments with a browser) and out-of-band (OOB) code entry for headless setups. Some instances may not support OOB; document this limitation.
- **Token expiry/revocation** -> Detect 401 responses and surface a clear error asking the user to re-authenticate. Don't attempt automatic token refresh as Mastodon access tokens are long-lived.
- **File-based credential storage** -> Suitable for single-user local tool usage. Not appropriate for multi-user server deployments. Document this constraint.
