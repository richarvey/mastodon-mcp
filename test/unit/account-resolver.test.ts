import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountResolveError, AccountResolver } from "../../src/lib/account-resolver.js";
import { TOKEN, mockFetch, storeWith } from "../helpers.js";

afterEach(() => vi.unstubAllGlobals());

describe("AccountResolver", () => {
  it("explains how to add an account when none is configured", () => {
    const resolver = new AccountResolver(storeWith());
    expect(() => resolver.resolve()).toThrow(AccountResolveError);
    expect(() => resolver.resolve()).toThrow(/mastodon_add_account/);
  });

  it("uses the only account automatically", () => {
    const resolver = new AccountResolver(storeWith("alice@one.example"));
    expect(resolver.resolve().username).toBe("alice");
  });

  it("asks for a choice when several accounts exist, listing them", () => {
    const resolver = new AccountResolver(storeWith("alice@one.example", "bob@two.example"));
    expect(() => resolver.resolve()).toThrow(/alice@one\.example, bob@two\.example/);
  });

  it("selects the requested account", () => {
    const resolver = new AccountResolver(storeWith("alice@one.example", "bob@two.example"));
    expect(resolver.resolve("bob@two.example").username).toBe("bob");
  });

  it("rejects an unknown handle and lists the available ones", () => {
    const resolver = new AccountResolver(storeWith("alice@one.example"));
    expect(() => resolver.resolve("eve@evil.example")).toThrow(/not found.*alice@one\.example/);
  });

  it("builds a client that talks to the account's own instance with its own token", async () => {
    const requests = mockFetch();
    const resolver = new AccountResolver(storeWith("alice@one.example", "bob@two.example"));
    await resolver.resolveClient("bob@two.example").client.get("/api/v1/x");
    expect(requests[0].url.origin).toBe("https://two.example");
    expect(requests[0].headers.Authorization).toBe(`Bearer ${TOKEN}-bob`);
  });

  it("adds https:// when the stored instance has no scheme", async () => {
    const requests = mockFetch();
    const store = storeWith();
    store.addAccount({ username: "c", instance: "bare.example", accessToken: "t", clientId: "i", clientSecret: "s" });
    await new AccountResolver(store).resolveClient().client.get("/x");
    expect(requests[0].url.origin).toBe("https://bare.example");
  });
});
