/**
 * Credential storage for Mastodon accounts.
 * Stores account data in ~/.mastodon-mcp/accounts.json
 */

import { readFile, writeFile, mkdir, chmod } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

export interface StoredAccount {
  username: string;
  instance: string;
  accessToken: string;
  clientId: string;
  clientSecret: string;
}

export interface PendingOAuth {
  instance: string;
  clientId: string;
  clientSecret: string;
  authUrl: string;
  redirectUri: string;
}

interface StoreData {
  accounts: StoredAccount[];
  pendingOAuth?: PendingOAuth;
}

export const STORE_DIR = join(homedir(), ".mastodon-mcp");
export const STORE_FILE = join(STORE_DIR, "accounts.json");
const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 16;

function deriveKey(passphrase: string, salt: Buffer): Buffer {
  return scryptSync(passphrase, salt, KEY_LENGTH);
}

function encrypt(data: string, passphrase: string): string {
  const salt = randomBytes(16);
  const key = deriveKey(passphrase, salt);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(data, "utf8", "hex");
  encrypted += cipher.final("hex");
  const tag = cipher.getAuthTag();
  return [
    salt.toString("hex"),
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted,
  ].join(":");
}

function decrypt(encryptedStr: string, passphrase: string): string {
  const [saltHex, ivHex, tagHex, encrypted] = encryptedStr.split(":");
  const salt = Buffer.from(saltHex, "hex");
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const key = deriveKey(passphrase, salt);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export class AccountStore {
  private passphrase: string;
  private data: StoreData = { accounts: [] };

  constructor(passphrase?: string) {
    this.passphrase = passphrase || "mastodon-mcp-default-key";
  }

  async load(): Promise<void> {
    try {
      const raw = await readFile(STORE_FILE, "utf8");
      if (raw.trim() === "") {
        this.data = { accounts: [] };
        return;
      }
      const decrypted = decrypt(raw, this.passphrase);
      this.data = JSON.parse(decrypted);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        this.data = { accounts: [] };
      } else {
        throw err;
      }
    }
  }

  async save(): Promise<void> {
    // Owner-only: the file holds OAuth tokens.
    await mkdir(STORE_DIR, { recursive: true, mode: 0o700 });
    const json = JSON.stringify(this.data, null, 2);
    const encrypted = encrypt(json, this.passphrase);
    await writeFile(STORE_FILE, encrypted, { encoding: "utf8", mode: 0o600 });
    // `mode` only applies when the file is created; tighten existing files too.
    await chmod(STORE_FILE, 0o600);
  }

  getAccounts(): StoredAccount[] {
    return [...this.data.accounts];
  }

  getAccount(username: string, instance: string): StoredAccount | undefined {
    const normalizedInstance = instance.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return this.data.accounts.find(
      (a) =>
        a.username === username &&
        a.instance.replace(/^https?:\/\//, "").replace(/\/+$/, "") === normalizedInstance,
    );
  }

  getAccountByHandle(handle: string): StoredAccount | undefined {
    // handle format: username@instance
    const match = handle.match(/^@?([^@]+)@(.+)$/);
    if (!match) return undefined;
    return this.getAccount(match[1], match[2]);
  }

  addAccount(account: StoredAccount): void {
    const existing = this.getAccount(account.username, account.instance);
    if (existing) {
      // Update existing
      Object.assign(existing, account);
    } else {
      this.data.accounts.push(account);
    }
  }

  removeAccount(username: string, instance: string): boolean {
    const normalizedInstance = instance.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    const idx = this.data.accounts.findIndex(
      (a) =>
        a.username === username &&
        a.instance.replace(/^https?:\/\//, "").replace(/\/+$/, "") === normalizedInstance,
    );
    if (idx === -1) return false;
    this.data.accounts.splice(idx, 1);
    return true;
  }

  setPendingOAuth(pending: PendingOAuth): void {
    this.data.pendingOAuth = pending;
  }

  getPendingOAuth(): PendingOAuth | undefined {
    return this.data.pendingOAuth;
  }

  clearPendingOAuth(): void {
    delete this.data.pendingOAuth;
  }

  accountHandle(account: StoredAccount): string {
    const instance = account.instance.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return `${account.username}@${instance}`;
  }
}
