/**
 * A tiny HTTP server that stands in for a Mastodon instance in end-to-end tests.
 */
import { createServer, Server } from "node:http";
import { AddressInfo } from "node:net";

export interface MockMastodon {
  url: string;
  requests: { method: string; path: string; authorization?: string; body: string }[];
  close: () => Promise<void>;
}

export async function startMockMastodon(): Promise<MockMastodon> {
  const requests: MockMastodon["requests"] = [];
  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const url = new URL(req.url ?? "/", "http://mock");
      requests.push({
        method: req.method ?? "GET",
        path: url.pathname + url.search,
        authorization: req.headers.authorization,
        body: Buffer.concat(chunks).toString(),
      });
      const send = (value: unknown, status = 200) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(value));
      };
      if (url.pathname === "/api/v1/apps") return send({ client_id: "cid", client_secret: "csecret" });
      if (url.pathname === "/oauth/token") return send({ access_token: "e2e-access-token" });
      if (url.pathname === "/api/v1/accounts/verify_credentials") return send({ username: "tester" });
      if (url.pathname === "/api/v1/timelines/home") return send([{ id: "1", content: "<p>hello fediverse</p>" }]);
      if (url.pathname === "/api/v1/statuses/404") return send({ error: "Record not found" }, 404);
      return send({ ok: true });
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
