#!/usr/bin/env node

/**
 * mastodon-mcp — Multi-tenant Mastodon MCP server
 *
 * Supports stdio and HTTP streaming transports.
 * Usage:
 *   mastodon-mcp                          # stdio transport (default)
 *   mastodon-mcp --transport http --port 3000  # HTTP streaming transport
 */

import { main } from "./cli.js";

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
