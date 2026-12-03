/**
 * The OAuth flow and account bookkeeping. These tests write the encrypted
 * store to the throwaway HOME set up in test/setup.ts.
 */
import { rm } from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountStore, STORE_DIR } from "../../src/auth/store.js";
import { RecordedRequest, call, connect, json, mockFetch } from "../helpers.js";

const INSTANCE = "https://social.example";

function mastodon(overrides: { apiVersion?: number; state?: unknown; tokenStatus?: number } = {}) {
  return (req: RecordedRequest) => {
    if (req.path === "/api/v1/apps") return json({ client_id: "cid", client_secret: "csecret" });
    if (req.path === "/api/v2/instance") return json({ api_versions: { mastodon: overrides.apiVersion ?? 12 } });
    if (req.path === "/oauth/token") {
      return overrides.tokenStatus
        ? json({ error: "invalid_grant" }, overrides.tokenStatus)
        : json({ access_token: "granted-token" });
    }
    if (req.path === "/api/v1/accounts/verify_credentials") {
      return json({ username: "newbie", ...(overrides.state ? { state: overrides.state } : {}) });
    }
    return undefined;
  };
}

let store: AccountStore;

beforeEach(async () => {
  await rm(STORE_DIR, { recursive: true, force: true });
  store = new AccountStore("test-passphrase");
});
afterEach(() => vi.unstubAllGlobals());

describe("mastodon_add_account", () => {
  it("registers an app and returns an authorization URL", async () => {
    const requests = mockFetch(mastodon());
    const client = await connect(store);
    const result = await call(client, "mastodon_add_account", { instance: "social.example" });

    expect(result.isError).toBe(false);
    expect(requests).toHaveLength(1);
    expect(requests[0].url.href).toBe(`${INSTANCE}/api/v1/apps`);
    expect(requests[0].body).toMatchObject({
      client_name: "mastodon-mcp",
      redirect_uris: "urn:ietf:wg:oauth:2.0:oob",
      scopes: "read write follow push",
    });

    const url = new URL(result.text.match(/https:\/\/\S+oauth\/authorize\S+/)![0]);
    expect(url.origin).toBe(INSTANCE);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "cid",
      scope: "read write follow push",
      redirect_uri: "urn:ietf:wg:oauth:2.0:oob",
      response_type: "code",
    });
    expect(result.text).not.toContain("csecret");
  });

  it("keeps an explicit scheme", async () => {
    const requests = mockFetch(mastodon());
    const client = await connect(store);
    await call(client, "mastodon_add_account", { instance: "http://localhost:3000" });
    expect(requests[0].url.origin).toBe("http://localhost:3000");
  });

  it("remembers the pending flow across restarts", async () => {
    mockFetch(mastodon());
    await call(await connect(store), "mastodon_add_account", { instance: "social.example" });
    const reloaded = new AccountStore("test-passphrase");
    await reloaded.load();
    expect(reloaded.getPendingOAuth()).toMatchObject({ instance: INSTANCE, clientId: "cid" });
  });

  it("adds prompt=create for sign-up on Mastodon 5.0+", async () => {
    const requests = mockFetch(mastodon({ apiVersion: 12 }));
    const result = await call(await connect(store), "mastodon_add_account", {
      instance: "social.example",
      signup: true,
    });
    expect(result.text).toContain("&prompt=create");
    expect(result.text).toMatch(/sign-up page/);
    expect(requests.map((r) => r.path)).toEqual(["/api/v1/apps", "/api/v2/instance"]);
  });

  it.each([
    ["an older server", mastodon({ apiVersion: 9 })],
    ["a server that does not report an API version", (req: RecordedRequest) =>
      req.path === "/api/v2/instance" ? json({}, 404) : mastodon()(req)],
  ])("warns when sign-up is requested on %s", async (_name, responder) => {
    mockFetch(responder);
    const result = await call(await connect(store), "mastodon_add_account", {
      instance: "social.example",
      signup: true,
    });
    expect(result.isError).toBe(false);
    expect(result.text).toMatch(/does not appear to support sign-up/);
  });

  it("reports a failed app registration", async () => {
    mockFetch(() => json({ error: "nope" }, 500));
    const result = await call(await connect(store), "mastodon_add_account", { instance: "social.example" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/Failed to register app/);
    expect(store.getPendingOAuth()).toBeUndefined();
  });
});

describe("mastodon_complete_auth", () => {
  it("needs a pending flow", async () => {
    const requests = mockFetch(mastodon());
    const result = await call(await connect(store), "mastodon_complete_auth", { code: "abc" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/mastodon_add_account first/);
    expect(requests).toHaveLength(0);
  });

  it("exchanges the code, verifies the account and stores it", async () => {
    const requests = mockFetch(mastodon());
    const client = await connect(store);
    await call(client, "mastodon_add_account", { instance: "social.example" });
    const result = await call(client, "mastodon_complete_auth", { code: "  the-code \n" });

    expect(result.isError).toBe(false);
    expect(result.text).toBe("Successfully authenticated as newbie@social.example. Account added.");

    const token = requests.find((r) => r.path === "/oauth/token")!;
    expect(token.body).toEqual({
      client_id: "cid",
      client_secret: "csecret",
      redirect_uri: "urn:ietf:wg:oauth:2.0:oob",
      grant_type: "authorization_code",
      code: "the-code",
      scope: "read write follow push",
    });
    const verify = requests.find((r) => r.path === "/api/v1/accounts/verify_credentials")!;
    expect(verify.headers.Authorization).toBe("Bearer granted-token");
    expect(verify.query).toEqual({ allow_nonfunctional: "true" });

    expect(store.getPendingOAuth()).toBeUndefined();
    const reloaded = new AccountStore("test-passphrase");
    await reloaded.load();
    expect(reloaded.getAccounts()).toEqual([
      {
        username: "newbie",
        instance: INSTANCE,
        accessToken: "granted-token",
        clientId: "cid",
        clientSecret: "csecret",
      },
    ]);
    expect(result.text).not.toContain("granted-token");
  });

  it("says so when the new account is not usable yet", async () => {
    mockFetch(
      mastodon({
        state: {
          functional: false,
          confirmed: false,
          approved: true,
          error_code: "pending_confirmation",
          error: "Your login is missing a confirmed e-mail address",
        },
      }),
    );
    const client = await connect(store);
    await call(client, "mastodon_add_account", { instance: "social.example", signup: true });
    const result = await call(client, "mastodon_complete_auth", { code: "abc" });
    expect(result.isError).toBe(false);
    expect(result.text).toMatch(/not usable yet \(Your login is missing a confirmed e-mail address\)/);
    expect(store.getAccounts()).toHaveLength(1);
  });

  it("says nothing extra for a functional account", async () => {
    mockFetch(mastodon({ state: { functional: true, confirmed: true, approved: true, error_code: null, error: null } }));
    const client = await connect(store);
    await call(client, "mastodon_add_account", { instance: "social.example" });
    const result = await call(client, "mastodon_complete_auth", { code: "abc" });
    expect(result.text).not.toMatch(/not usable/);
  });

  it("keeps the pending flow when the code is rejected, so it can be retried", async () => {
    mockFetch(mastodon({ tokenStatus: 400 }));
    const client = await connect(store);
    await call(client, "mastodon_add_account", { instance: "social.example" });
    const result = await call(client, "mastodon_complete_auth", { code: "wrong" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/Failed to complete OAuth/);
    expect(store.getAccounts()).toEqual([]);
    expect(store.getPendingOAuth()).toBeDefined();
  });
});

describe("mastodon_list_accounts and mastodon_remove_account", () => {
  const add = (username: string) =>
    store.addAccount({
      username,
      instance: INSTANCE,
      accessToken: `token-${username}`,
      clientId: "cid",
      clientSecret: "csecret",
    });

  it("suggests adding an account when there are none", async () => {
    const result = await call(await connect(store), "mastodon_list_accounts");
    expect(result.text).toMatch(/No accounts configured/);
  });

  it("lists handles without exposing tokens", async () => {
    add("alice");
    add("bob");
    const result = await call(await connect(store), "mastodon_list_accounts");
    expect(result.text).toBe("Configured accounts:\n- alice@social.example\n- bob@social.example");
    expect(result.text).not.toContain("token-");
  });

  it("revokes the token and forgets the account", async () => {
    add("alice");
    add("bob");
    const requests = mockFetch();
    const result = await call(await connect(store), "mastodon_remove_account", { account: "alice@social.example" });

    expect(result.isError).toBe(false);
    expect(requests).toHaveLength(1);
    expect(requests[0].url.href).toBe(`${INSTANCE}/oauth/revoke`);
    expect(requests[0].body).toEqual({ client_id: "cid", client_secret: "csecret", token: "token-alice" });
    expect(store.getAccounts().map((a) => a.username)).toEqual(["bob"]);

    const reloaded = new AccountStore("test-passphrase");
    await reloaded.load();
    expect(reloaded.getAccounts().map((a) => a.username)).toEqual(["bob"]);
  });

  it("still removes the account when revocation fails", async () => {
    add("alice");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const result = await call(await connect(store), "mastodon_remove_account", { account: "alice@social.example" });
    expect(result.isError).toBe(false);
    expect(store.getAccounts()).toEqual([]);
  });

  it("reports an unknown account", async () => {
    add("alice");
    const requests = mockFetch();
    const result = await call(await connect(store), "mastodon_remove_account", { account: "eve@social.example" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/not found/);
    expect(requests).toHaveLength(0);
    expect(store.getAccounts()).toHaveLength(1);
  });
});
