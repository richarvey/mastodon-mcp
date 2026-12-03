import { readFile, stat, writeFile, mkdir, chmod } from "node:fs/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { AccountStore, STORE_DIR, STORE_FILE, StoredAccount } from "../../src/auth/store.js";
import { rm } from "node:fs/promises";

const account: StoredAccount = {
  username: "alice",
  instance: "https://mastodon.example",
  accessToken: "secret-access-token",
  clientId: "client-id",
  clientSecret: "secret-client-secret",
};

beforeEach(async () => {
  await rm(STORE_DIR, { recursive: true, force: true });
});

describe("AccountStore persistence", () => {
  it("keeps its data under the (test) home directory", () => {
    expect(STORE_FILE.startsWith(process.env.HOME as string)).toBe(true);
  });

  it("starts empty when no file exists", async () => {
    const store = new AccountStore("pw");
    await store.load();
    expect(store.getAccounts()).toEqual([]);
  });

  it("treats an empty file as an empty store", async () => {
    await mkdir(STORE_DIR, { recursive: true });
    await writeFile(STORE_FILE, "  \n");
    const store = new AccountStore("pw");
    await store.load();
    expect(store.getAccounts()).toEqual([]);
  });

  it("round-trips accounts and pending OAuth state through the encrypted file", async () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    store.setPendingOAuth({
      instance: "https://other.example",
      clientId: "c",
      clientSecret: "s",
      authUrl: "https://other.example/oauth/authorize",
      redirectUri: "urn:ietf:wg:oauth:2.0:oob",
    });
    await store.save();

    const reloaded = new AccountStore("pw");
    await reloaded.load();
    expect(reloaded.getAccounts()).toEqual([account]);
    expect(reloaded.getPendingOAuth()?.instance).toBe("https://other.example");
  });

  it("does not write secrets to disk in plain text", async () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    await store.save();
    const raw = await readFile(STORE_FILE, "utf8");
    expect(raw).not.toContain(account.accessToken);
    expect(raw).not.toContain(account.clientSecret);
    expect(raw).not.toContain("alice");
    expect(raw).toMatch(/^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/);
  });

  it("uses a fresh salt and IV for every save", async () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    await store.save();
    const first = await readFile(STORE_FILE, "utf8");
    await store.save();
    const second = await readFile(STORE_FILE, "utf8");
    expect(second).not.toBe(first);
    expect(second.split(":")[0]).not.toBe(first.split(":")[0]);
    expect(second.split(":")[1]).not.toBe(first.split(":")[1]);
  });

  it("refuses to load with the wrong passphrase", async () => {
    const store = new AccountStore("right");
    store.addAccount(account);
    await store.save();
    await expect(new AccountStore("wrong").load()).rejects.toThrow();
  });

  it("refuses to load a file that has been tampered with", async () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    await store.save();
    const raw = await readFile(STORE_FILE, "utf8");
    const parts = raw.split(":");
    const flipped = parts[3][0] === "0" ? "1" : "0";
    parts[3] = flipped + parts[3].slice(1);
    await writeFile(STORE_FILE, parts.join(":"));
    await expect(new AccountStore("pw").load()).rejects.toThrow();
  });

  it.skipIf(process.platform === "win32")("creates the file readable by the owner only", async () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    await store.save();
    expect((await stat(STORE_FILE)).mode & 0o777).toBe(0o600);
    expect((await stat(STORE_DIR)).mode & 0o777).toBe(0o700);
  });

  it.skipIf(process.platform === "win32")("tightens the permissions of an existing file", async () => {
    await mkdir(STORE_DIR, { recursive: true });
    await writeFile(STORE_FILE, "");
    await chmod(STORE_FILE, 0o644);
    const store = new AccountStore("pw");
    await store.load();
    store.addAccount(account);
    await store.save();
    expect((await stat(STORE_FILE)).mode & 0o777).toBe(0o600);
  });
});

describe("AccountStore accounts", () => {
  it("finds accounts regardless of scheme, trailing slash or leading @", () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    expect(store.getAccount("alice", "mastodon.example")).toEqual(account);
    expect(store.getAccount("alice", "https://mastodon.example/")).toEqual(account);
    expect(store.getAccountByHandle("alice@mastodon.example")).toEqual(account);
    expect(store.getAccountByHandle("@alice@mastodon.example")).toEqual(account);
  });

  it("returns undefined for unknown or malformed handles", () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    expect(store.getAccountByHandle("bob@mastodon.example")).toBeUndefined();
    expect(store.getAccountByHandle("alice@elsewhere.example")).toBeUndefined();
    expect(store.getAccountByHandle("alice")).toBeUndefined();
  });

  it("formats handles without the scheme", () => {
    const store = new AccountStore("pw");
    expect(store.accountHandle({ ...account, instance: "https://mastodon.example/" })).toBe(
      "alice@mastodon.example",
    );
  });

  it("updates an existing account instead of duplicating it", () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    store.addAccount({ ...account, accessToken: "rotated" });
    expect(store.getAccounts()).toHaveLength(1);
    expect(store.getAccounts()[0].accessToken).toBe("rotated");
  });

  it("removes accounts and reports whether anything was removed", () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    expect(store.removeAccount("alice", "mastodon.example")).toBe(true);
    expect(store.removeAccount("alice", "mastodon.example")).toBe(false);
    expect(store.getAccounts()).toEqual([]);
  });

  it("returns a copy of the account list", () => {
    const store = new AccountStore("pw");
    store.addAccount(account);
    store.getAccounts().pop();
    expect(store.getAccounts()).toHaveLength(1);
  });

  it("sets and clears pending OAuth state", () => {
    const store = new AccountStore("pw");
    expect(store.getPendingOAuth()).toBeUndefined();
    store.setPendingOAuth({ instance: "i", clientId: "c", clientSecret: "s", authUrl: "u", redirectUri: "r" });
    expect(store.getPendingOAuth()?.clientId).toBe("c");
    store.clearPendingOAuth();
    expect(store.getPendingOAuth()).toBeUndefined();
  });
});
