/**
 * End-to-end: run the built server (dist/index.js) as a real process and talk
 * to it over both transports, with a mock Mastodon instance behind it.
 * Run `npm run build` first; `npm run test:e2e` does that for you.
 */
import { ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MockMastodon, startMockMastodon } from "./mock-mastodon.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const entry = join(root, "dist", "index.js");
const version = JSON.parse(await readFile(join(root, "package.json"), "utf8")).version;

let mastodon: MockMastodon;
let home: string;

const text = (result: Awaited<ReturnType<Client["callTool"]>>) =>
  (result.content as { text: string }[])[0].text;

async function addAccount(client: Client): Promise<void> {
  await client.callTool({ name: "mastodon_add_account", arguments: { instance: mastodon.url } });
  const done = await client.callTool({ name: "mastodon_complete_auth", arguments: { code: "code" } });
  expect(text(done)).toMatch(/Successfully authenticated as tester@127\.0\.0\.1/);
}

beforeAll(async () => {
  expect(existsSync(entry), "dist/index.js is missing: run `npm run build`").toBe(true);
  mastodon = await startMockMastodon();
});
afterAll(() => mastodon.close());

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "mastodon-mcp-e2e-"));
  mastodon.requests.length = 0;
});
afterEach(() => rm(home, { recursive: true, force: true }));

const env = () => ({ ...process.env, HOME: home, USERPROFILE: home }) as Record<string, string>;

describe("stdio transport", () => {
  const start = async (...args: string[]) => {
    const client = new Client({ name: "e2e", version: "0.0.0" });
    await client.connect(
      new StdioClientTransport({ command: process.execPath, args: [entry, ...args], env: env(), stderr: "ignore" }),
    );
    return client;
  };

  it("completes the MCP handshake and lists its tools", async () => {
    const client = await start();
    expect(client.getServerVersion()).toMatchObject({ name: "mastodon-mcp", version });
    expect(client.getInstructions()).toMatch(/Mastodon/);
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThan(90);
    expect(tools.map((t) => t.name)).toContain("mastodon_create_status");
    await client.close();
  });

  it("adds an account through OAuth and uses it", async () => {
    const client = await start("--passphrase", "e2e-passphrase");
    await addAccount(client);

    const timeline = await client.callTool({
      name: "mastodon_get_timeline_home",
      arguments: { exclude_reblogs: true, limit: 5 },
    });
    expect(JSON.parse(text(timeline))).toEqual([{ id: "1", content: "<p>hello fediverse</p>" }]);
    const request = mastodon.requests.at(-1)!;
    expect(request.path).toBe("/api/v1/timelines/home?exclude_reblogs=true&limit=5");
    expect(request.authorization).toBe("Bearer e2e-access-token");

    const missing = await client.callTool({ name: "mastodon_get_status", arguments: { id: "404" } });
    expect(missing.isError).toBe(true);
    expect(text(missing)).toContain("Record not found");
    await client.close();
  });

  it("stores credentials encrypted, owner-only, and reuses them after a restart", async () => {
    const first = await start("--passphrase", "e2e-passphrase");
    await addAccount(first);
    await first.close();

    const file = join(home, ".mastodon-mcp", "accounts.json");
    const raw = await readFile(file, "utf8");
    expect(raw).not.toContain("e2e-access-token");
    expect(raw).not.toContain("csecret");
    if (process.platform !== "win32") expect((await stat(file)).mode & 0o777).toBe(0o600);

    const second = await start("--passphrase", "e2e-passphrase");
    const accounts = await second.callTool({ name: "mastodon_list_accounts", arguments: {} });
    expect(text(accounts)).toContain("tester@127.0.0.1");
    await second.close();
  });

  it("does not start with the wrong passphrase", async () => {
    const first = await start("--passphrase", "right");
    await addAccount(first);
    await first.close();
    await expect(start("--passphrase", "wrong")).rejects.toThrow();
  });
});

describe("streamable HTTP transport", () => {
  let child: ChildProcess;
  let base: string;

  const freePort = () =>
    new Promise<number>((resolve) => {
      const probe = createServer();
      probe.listen(0, "127.0.0.1", () => {
        const { port } = probe.address() as { port: number };
        probe.close(() => resolve(port));
      });
    });

  beforeEach(async () => {
    const port = await freePort();
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, [entry, "--transport", "http", "--port", String(port)], {
      env: env(),
      stdio: ["ignore", "ignore", "pipe"],
    });
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("server did not start")), 10_000);
      child.stderr!.on("data", (chunk: Buffer) => {
        if (chunk.toString().includes("running on")) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.once("exit", (code) => reject(new Error(`server exited with ${code}`)));
    });
  });
  afterEach(() => {
    child.kill();
  });

  const connect = async () => {
    const client = new Client({ name: "e2e-http", version: "0.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`)));
    return client;
  };

  it("serves several clients at once, sharing accounts between them", async () => {
    const one = await connect();
    const two = await connect();
    expect((await one.listTools()).tools.length).toBeGreaterThan(90);
    expect((await two.listTools()).tools.length).toBeGreaterThan(90);

    await addAccount(one);
    const accounts = await two.callTool({ name: "mastodon_list_accounts", arguments: {} });
    expect(text(accounts)).toContain("tester@127.0.0.1");

    await one.close();
    expect((await two.listTools()).tools.length).toBeGreaterThan(90);
    await two.close();
  });

  it("answers 404 outside /mcp and 400 for a session it does not know", async () => {
    expect((await fetch(`${base}/`)).status).toBe(404);
    expect((await fetch(`${base}/accounts.json`)).status).toBe(404);
    const unknown = await fetch(`${base}/mcp`, { headers: { "mcp-session-id": "made-up" } });
    expect(unknown.status).toBe(400);
    const deleted = await fetch(`${base}/mcp`, { method: "DELETE", headers: { "mcp-session-id": "made-up" } });
    expect(deleted.status).toBe(400);
  });
});
