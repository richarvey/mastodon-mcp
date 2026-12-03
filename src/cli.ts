/**
 * Command-line entry: parses options and serves over stdio or streamable HTTP.
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "node:http";
import { AccountStore } from "./auth/store.js";
import { createMastodonServer } from "./server.js";

export function parseArgs(argv: string[] = process.argv.slice(2)): { transport: "stdio" | "http"; port: number; passphrase?: string } {
  const args = argv;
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

export async function main(): Promise<void> {
  const { transport, port, passphrase } = parseArgs();

  // Initialize account store
  const store = new AccountStore(passphrase);
  await store.load();

  if (transport === "stdio") {
    const stdioTransport = new StdioServerTransport();
    await createMastodonServer(store).connect(stdioTransport);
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

        // Each session gets its own server instance: an MCP server can only be
        // connected to one transport at a time. They all share the account store.
        await createMastodonServer(store).connect(newTransport);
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
