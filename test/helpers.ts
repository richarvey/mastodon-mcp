/**
 * Shared test helpers: a recording fetch mock and an in-memory MCP client.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { vi } from "vitest";
import { AccountStore } from "../src/auth/store.js";
import { createMastodonServer } from "../src/server.js";

export const INSTANCE = "https://mastodon.example";
export const TOKEN = "test-access-token";

export interface RecordedRequest {
  method: string;
  url: URL;
  /** Path without the query string. */
  path: string;
  /** Query parameters; `key[]` parameters are collected into arrays under `key`. */
  query: Record<string, string | string[]>;
  headers: Record<string, string>;
  /** Parsed JSON body, the field names of a multipart body, or undefined. */
  body: unknown;
  isForm: boolean;
}

export type Responder = (req: RecordedRequest) => Response | undefined | void;

export function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** Replace global fetch with a recorder. Unhandled requests get `{ ok: true }`. */
export function mockFetch(responder?: Responder): RecordedRequest[] {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      const query: Record<string, string | string[]> = {};
      for (const [key, value] of url.searchParams) {
        if (key.endsWith("[]")) {
          const name = key.slice(0, -2);
          query[name] = [...((query[name] as string[] | undefined) ?? []), value];
        } else {
          query[key] = value;
        }
      }
      const isForm = init.body instanceof FormData;
      let body: unknown;
      if (isForm) body = [...(init.body as FormData).keys()];
      else if (typeof init.body === "string") body = JSON.parse(init.body);
      const req: RecordedRequest = {
        method: init.method ?? "GET",
        url,
        path: url.pathname,
        query,
        headers: (init.headers ?? {}) as Record<string, string>,
        body,
        isForm,
      };
      requests.push(req);
      return responder?.(req) ?? json({ ok: true });
    }),
  );
  return requests;
}

/** An in-memory store holding the given accounts (nothing is written to disk). */
export function storeWith(...handles: string[]): AccountStore {
  const store = new AccountStore("test-passphrase");
  for (const handle of handles) {
    const [username, host] = handle.split("@");
    store.addAccount({
      username,
      instance: `https://${host}`,
      accessToken: `${TOKEN}-${username}`,
      clientId: "client-id",
      clientSecret: "client-secret",
    });
  }
  return store;
}

/** Connect an MCP client to a fresh server over an in-memory transport. */
export async function connect(store: AccountStore): Promise<Client> {
  const server = createMastodonServer(store);
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(clientSide);
  return client;
}

export interface CallResult {
  text: string;
  isError: boolean;
}

export async function call(
  client: Client,
  name: string,
  args: Record<string, unknown> = {},
): Promise<CallResult> {
  const result = await client.callTool({ name, arguments: args });
  const content = result.content as { type: string; text: string }[];
  return { text: content.map((c) => c.text).join("\n"), isError: result.isError === true };
}
