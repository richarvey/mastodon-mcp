/**
 * Account disambiguation - resolves which account to use for a given tool call.
 */

import { AccountStore, StoredAccount } from "../auth/store.js";
import { MastodonClient } from "./mastodon-client.js";

export class AccountResolveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountResolveError";
  }
}

export class AccountResolver {
  constructor(private store: AccountStore) {}

  /**
   * Resolve which account to use.
   * - If `account` handle is provided, look it up.
   * - If only one account is registered, use it.
   * - If multiple accounts exist and none specified, throw disambiguation error.
   */
  resolve(accountHandle?: string): StoredAccount {
    const accounts = this.store.getAccounts();

    if (accounts.length === 0) {
      throw new AccountResolveError(
        "No Mastodon accounts configured. Use mastodon_add_account to add one.",
      );
    }

    if (accountHandle) {
      const account = this.store.getAccountByHandle(accountHandle);
      if (!account) {
        const available = accounts
          .map((a) => this.store.accountHandle(a))
          .join(", ");
        throw new AccountResolveError(
          `Account "${accountHandle}" not found. Available accounts: ${available}`,
        );
      }
      return account;
    }

    if (accounts.length === 1) {
      return accounts[0];
    }

    const available = accounts
      .map((a) => this.store.accountHandle(a))
      .join(", ");
    throw new AccountResolveError(
      `Multiple accounts configured. Please specify which account to use with the "account" parameter. Available accounts: ${available}`,
    );
  }

  /**
   * Resolve and return a MastodonClient for the resolved account.
   */
  resolveClient(accountHandle?: string): { client: MastodonClient; account: StoredAccount } {
    const account = this.resolve(accountHandle);
    const instanceUrl = account.instance.startsWith("http")
      ? account.instance
      : `https://${account.instance}`;
    const client = new MastodonClient({
      instanceUrl,
      accessToken: account.accessToken,
    });
    return { client, account };
  }
}
