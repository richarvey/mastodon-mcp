## ADDED Requirements

### Requirement: Server supports stdio transport
The server SHALL support the MCP stdio transport for local CLI tool integration. The server MUST read JSON-RPC messages from stdin and write responses to stdout.

#### Scenario: stdio connection
- **WHEN** the server is launched with `--transport stdio` (or as default)
- **THEN** the server reads MCP JSON-RPC messages from stdin and writes responses to stdout

### Requirement: Server supports HTTP streaming transport
The server SHALL support the MCP streamable HTTP transport for remote/web client integration. The server MUST accept HTTP connections on a configurable port.

#### Scenario: HTTP streaming connection
- **WHEN** the server is launched with `--transport http --port 3000`
- **THEN** the server listens on port 3000 and accepts MCP streamable HTTP connections

#### Scenario: Default port
- **WHEN** the server is launched with `--transport http` without specifying a port
- **THEN** the server listens on port 3000 by default

### Requirement: Server provides agent instructions on connection
The server SHALL provide instructions to the connected agent during MCP initialization. The instructions MUST describe available tool categories, multi-account behavior, and how account disambiguation works.

#### Scenario: Agent connects and receives instructions
- **WHEN** an agent establishes an MCP connection
- **THEN** the server returns an `instructions` field in the initialize response describing capabilities and multi-account usage

### Requirement: Server exposes tool metadata
The server SHALL expose all registered Mastodon tools via the MCP `tools/list` method with proper names, descriptions, and JSON Schema input definitions.

#### Scenario: Agent lists available tools
- **WHEN** an agent calls `tools/list`
- **THEN** the server returns all registered Mastodon tools with descriptions and input schemas
