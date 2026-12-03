#!/usr/bin/env node

/**
 * mastodon-mcp — Multi-tenant Mastodon MCP server
 *
 * Supports stdio and HTTP streaming transports.
 * Usage:
 *   mastodon-mcp                          # stdio transport (default)
 *   mastodon-mcp --transport http --port 3000  # HTTP streaming transport
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "node:http";
import { AccountStore } from "./auth/store.js";
import { AccountResolver } from "./lib/account-resolver.js";
import { registerAccountManagementTools } from "./tools/account-management.js";
import { registerStatusTools } from "./tools/statuses.js";
import { registerTimelineTools } from "./tools/timelines.js";
import { registerAccountTools } from "./tools/accounts.js";
import { registerSearchTools } from "./tools/search.js";
import { registerNotificationTools } from "./tools/notifications.js";
import { registerMediaTools } from "./tools/media.js";
import { registerInstanceTools } from "./tools/instance.js";
import { registerConversationTools } from "./tools/conversations.js";
import { registerListTools } from "./tools/lists.js";
import { registerFilterTools } from "./tools/filters.js";
import { registerCollectionTools } from "./tools/collections.js";
import { registerProfileTools } from "./tools/profile.js";
import { registerAnnualReportTools } from "./tools/annual-reports.js";

const SERVER_INSTRUCTIONS = `You are connected to a Mastodon MCP server that provides tools for interacting with the Mastodon social network API.

## Multi-Account Support
This server supports multiple Mastodon accounts across different instances. Each tool that performs an action accepts an optional "account" parameter in the format "username@instance" (e.g., "alice@mastodon.social").

- If only one account is configured, it will be used automatically.
- If multiple accounts are configured and no account is specified, you will receive an error listing available accounts. Ask the user which account to use.
- Use mastodon_list_accounts to see all configured accounts.

## Getting Started
1. Use mastodon_add_account to connect a Mastodon account
2. Follow the OAuth flow by visiting the provided URL
3. Use mastodon_complete_auth with the authorization code to finish setup

## Available Tool Groups
- Account Management: add, remove, list accounts
- Statuses: create, edit, delete, boost, favourite, bookmark toots; quote posts and quote policies
- Timelines: home, public, hashtag, list timelines
- Accounts: profiles, follow, mute, block, relationships
- Search: search accounts, statuses, hashtags
- Notifications: list, filter, dismiss notifications, individually or grouped
- Media: upload and manage media attachments
- Instance: instance info, trends, custom emojis, announcements
- Collections: public, curated lists of accounts
- Profile: edit the profile, featured accounts and featured hashtags
- Annual Reports: year-in-review (Wrapstodon) reports
- Conversations: direct message conversations
- Lists: create and manage lists
- Filters: content filters`;

function parseArgs(): { transport: "stdio" | "http"; port: number; passphrase?: string } {
  const args = process.argv.slice(2);
  let transport: "stdio" | "http" = "stdio";
  let port = 3000;
  let passphrase: string | undefined;

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--transport":
        transport = args[++i] as "stdio" | "http";
        break;
      case "--port":
        port = parseInt(args[++i], 10);
        break;
      case "--passphrase":
        passphrase = args[++i];
        break;
    }
  }

  return { transport, port, passphrase };
}

async function main(): Promise<void> {
  const { transport, port, passphrase } = parseArgs();

  // Initialize account store
  const store = new AccountStore(passphrase);
  await store.load();

  // Initialize account resolver
  const resolver = new AccountResolver(store);

  // Create MCP server
  const server = new McpServer(
    {
      name: "mastodon-mcp",
      version: "1.1.0",
    },
    {
      instructions: SERVER_INSTRUCTIONS,
    },
  );

  // Register all tools
  registerAccountManagementTools(server, store);
  registerStatusTools(server, resolver);
  registerTimelineTools(server, resolver);
  registerAccountTools(server, resolver);
  registerSearchTools(server, resolver);
  registerNotificationTools(server, resolver);
  registerMediaTools(server, resolver);
  registerInstanceTools(server, resolver);
  registerConversationTools(server, resolver);
  registerListTools(server, resolver);
  registerFilterTools(server, resolver);
  registerCollectionTools(server, resolver);
  registerProfileTools(server, resolver);
  registerAnnualReportTools(server, resolver);

  if (transport === "stdio") {
    const stdioTransport = new StdioServerTransport();
    await server.connect(stdioTransport);
    console.error("mastodon-mcp server running on stdio");
  } else {
    const httpServer = createServer();
    const sessions = new Map<string, StreamableHTTPServerTransport>();

    httpServer.on("request", async (req, res) => {
      const url = new URL(req.url || "/", `http://localhost:${port}`);

      if (url.pathname === "/mcp" && req.method === "POST") {
        // Check for existing session
        const sessionId = req.headers["mcp-session-id"] as string | undefined;

        if (sessionId && sessions.has(sessionId)) {
          const session = sessions.get(sessionId)!;
          await session.handleRequest(req, res);
          return;
        }

        // New session
        const newTransport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => crypto.randomUUID(),
          onsessioninitialized: (id) => {
            sessions.set(id, newTransport);
          },
        });

        newTransport.onclose = () => {
          const id = [...sessions.entries()].find(([, t]) => t === newTransport)?.[0];
          if (id) sessions.delete(id);
        };

        await server.connect(newTransport);
        await newTransport.handleRequest(req, res);
      } else if (url.pathname === "/mcp" && req.method === "GET") {
        const sessionId = req.headers["mcp-session-id"] as string | undefined;
        if (sessionId && sessions.has(sessionId)) {
          const session = sessions.get(sessionId)!;
          await session.handleRequest(req, res);
        } else {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "No valid session" }));
        }
      } else if (url.pathname === "/mcp" && req.method === "DELETE") {
        const sessionId = req.headers["mcp-session-id"] as string | undefined;
        if (sessionId && sessions.has(sessionId)) {
          const session = sessions.get(sessionId)!;
          await session.handleRequest(req, res);
          sessions.delete(sessionId);
        } else {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "No valid session" }));
        }
      } else {
        res.writeHead(404);
        res.end("Not found");
      }
    });

    httpServer.listen(port, () => {
      console.error(`mastodon-mcp server running on http://localhost:${port}/mcp`);
    });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
