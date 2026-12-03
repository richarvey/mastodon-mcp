/**
 * Tool behaviour beyond "which request is sent": errors, account selection,
 * file uploads and the special cases in individual tools.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TOKEN, call, connect, json, mockFetch, storeWith } from "../helpers.js";

let dir: string;
let image: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "mastodon-mcp-files-"));
  image = join(dir, "picture.png");
  await writeFile(image, "not really a png");
});
afterAll(() => rm(dir, { recursive: true, force: true }));
afterEach(() => vi.unstubAllGlobals());

describe("account selection", () => {
  it("fails with a helpful message when no account is configured", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith());
    const result = await call(client, "mastodon_get_timeline_home");
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/mastodon_add_account/);
    expect(requests).toHaveLength(0);
  });

  it("refuses to guess between several accounts", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("alice@one.example", "bob@two.example"));
    const result = await call(client, "mastodon_create_status", { status: "hi" });
    expect(result.isError).toBe(true);
    expect(result.text).toContain("alice@one.example, bob@two.example");
    expect(requests).toHaveLength(0);
  });

  it("uses the named account's instance and token", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("alice@one.example", "bob@two.example"));
    const result = await call(client, "mastodon_create_status", { status: "hi", account: "bob@two.example" });
    expect(result.isError).toBe(false);
    expect(requests[0].url.origin).toBe("https://two.example");
    expect(requests[0].headers.Authorization).toBe(`Bearer ${TOKEN}-bob`);
  });

  it("rejects an account that is not configured", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("alice@one.example"));
    const result = await call(client, "mastodon_get_timeline_home", { account: "eve@evil.example" });
    expect(result.isError).toBe(true);
    expect(requests).toHaveLength(0);
  });
});

describe("error handling", () => {
  it("reports Mastodon API errors as tool errors, with status and message", async () => {
    mockFetch(() => json({ error: "Record not found" }, 404));
    const client = await connect(storeWith("ric@mastodon.example"));
    for (const tool of ["mastodon_get_status", "mastodon_get_collection"]) {
      const result = await call(client, tool, { id: "404" });
      expect(result.isError).toBe(true);
      expect(result.text).toContain("404");
      expect(result.text).toContain("Record not found");
    }
  });

  it("reports network failures as tool errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("getaddrinfo ENOTFOUND")));
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_get_instance");
    expect(result.isError).toBe(true);
    expect(result.text).toContain("ENOTFOUND");
  });

  it("never leaks the access token in an error", async () => {
    mockFetch(() => json({ error: "The access token is invalid" }, 401));
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_get_own_account");
    expect(result.isError).toBe(true);
    expect(result.text).not.toContain(TOKEN);
  });

  it("rejects arguments that do not match the schema before calling Mastodon", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    const attempts: [string, Record<string, unknown>][] = [
      ["mastodon_get_status", {}],
      ["mastodon_create_status", { status: "x", visibility: "everyone" }],
      ["mastodon_set_status_quote_policy", { id: "1", quote_approval_policy: "friends" }],
      ["mastodon_create_filter", { title: "t", context: ["home"], filter_action: "delete" }],
      ["mastodon_get_annual_report", { year: "2026" }],
    ];
    for (const [tool, args] of attempts) {
      const failed = await client
        .callTool({ name: tool, arguments: args })
        .then((r) => r.isError === true)
        .catch(() => true);
      expect(failed, `${tool} accepted ${JSON.stringify(args)}`).toBe(true);
    }
    expect(requests).toHaveLength(0);
  });
});

describe("statuses", () => {
  it("returns the API response as JSON text", async () => {
    mockFetch(() => json({ id: "110", content: "<p>hello</p>" }));
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_get_status", { id: "110" });
    expect(JSON.parse(result.text)).toEqual({ id: "110", content: "<p>hello</p>" });
  });

  it("builds a poll with defaults for expiry and multiple choice", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_create_status", { status: "tea?", poll_options: ["yes", "no"] });
    expect(requests[0].body).toEqual({
      status: "tea?",
      poll: { options: ["yes", "no"], expires_in: 86400, multiple: false },
    });
  });

  it("passes scheduling through", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_create_status", { status: "later", scheduled_at: "2027-01-01T09:00:00Z" });
    expect(requests[0].body).toEqual({ status: "later", scheduled_at: "2027-01-01T09:00:00Z" });
  });

  it("asks Mastodon to delete media only when told to", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_delete_status", { id: "1", delete_media: true });
    expect(requests[0].query).toEqual({ delete_media: "true" });
  });
});

describe("search", () => {
  it("rejects an empty or blank query without calling Mastodon", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    for (const q of ["", "   "]) {
      const result = await call(client, "mastodon_search", { q });
      expect(result.isError).toBe(true);
      expect(result.text).toMatch(/must not be empty/);
    }
    expect(requests).toHaveLength(0);
  });
});

describe("accounts", () => {
  it("can ask for a non-functional account's details", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_get_own_account", { allow_nonfunctional: true });
    expect(requests[0].query).toEqual({ allow_nonfunctional: "true" });
  });

  it("lists another account's featured accounts when given an ID", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_get_endorsements", { account_id: "5", limit: 3 });
    expect(requests[0].path).toBe("/api/v1/accounts/5/endorsements");
    expect(requests[0].query).toEqual({ limit: "3" });
  });
});

describe("confirmation messages", () => {
  it.each([
    ["mastodon_dismiss_notification", { id: "8" }, "Notification 8 dismissed."],
    ["mastodon_clear_notifications", {}, "All notifications cleared."],
    ["mastodon_dismiss_notification_group", { group_key: "k" }, "Notification group k dismissed."],
    ["mastodon_delete_collection", { id: "3" }, "Collection 3 deleted."],
    ["mastodon_delete_media", { id: "4" }, "Media attachment 4 deleted."],
    ["mastodon_add_list_accounts", { id: "3", account_ids: ["5", "6"] }, "Added 2 account(s) to list 3."],
    ["mastodon_remove_list_accounts", { id: "3", account_ids: ["5"] }, "Removed 1 account(s) from list 3."],
  ])("%s confirms what it did", async (tool, args, message) => {
    mockFetch(() => new Response(null, { status: 200 }));
    const client = await connect(storeWith("ric@mastodon.example"));
    expect((await call(client, tool, args)).text).toBe(message);
  });

  it("explains that annual report generation continues in the background", async () => {
    mockFetch(() => new Response(null, { status: 202 }));
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_generate_annual_report", { year: 2026 });
    expect(result.isError).toBe(false);
    expect(result.text).toMatch(/mastodon_get_annual_report_state/);
  });
});

describe("media upload", () => {
  it("uploads a local file as multipart form data with its metadata", async () => {
    const requests = mockFetch(() => json({ id: "77", type: "image" }));
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_upload_media", {
      file_path: image,
      description: "A picture",
      focus: "0,0",
    });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text).id).toBe("77");
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe("POST");
    expect(requests[0].path).toBe("/api/v2/media");
    expect(requests[0].isForm).toBe(true);
    expect(requests[0].body).toEqual(["file", "description", "focus"]);
  });

  it("fails cleanly when the file does not exist", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_upload_media", { file_path: join(dir, "missing.png") });
    expect(result.isError).toBe(true);
    expect(result.text).toContain("ENOENT");
    expect(requests).toHaveLength(0);
  });
});

describe("profile update", () => {
  it("sends text fields as JSON, renaming fields to fields_attributes", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_update_profile", {
      display_name: "Ric",
      note: "Hello",
      show_featured: false,
      attribution_domains: ["example.org"],
      fields: [{ name: "Site", value: "https://example.org" }],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe("PATCH");
    expect(requests[0].path).toBe("/api/v1/profile");
    expect(requests[0].body).toEqual({
      display_name: "Ric",
      note: "Hello",
      show_featured: false,
      attribution_domains: ["example.org"],
      fields_attributes: [{ name: "Site", value: "https://example.org" }],
    });
  });

  it("uploads images in a separate multipart request", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_update_profile", {
      display_name: "Ric",
      avatar_path: image,
      header_path: image,
      avatar_description: "me",
    });
    expect(requests).toHaveLength(2);
    expect(requests[0].body).toEqual({ display_name: "Ric", avatar_description: "me" });
    expect(requests[1].method).toBe("PATCH");
    expect(requests[1].isForm).toBe(true);
    expect(requests[1].body).toEqual(["avatar", "header"]);
  });

  it("sends only the multipart request when just an image changes", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    await call(client, "mastodon_update_profile", { avatar_path: image });
    expect(requests).toHaveLength(1);
    expect(requests[0].isForm).toBe(true);
  });

  it("refuses an update with nothing in it", async () => {
    const requests = mockFetch();
    const client = await connect(storeWith("ric@mastodon.example"));
    const result = await call(client, "mastodon_update_profile");
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/Nothing to update/);
    expect(requests).toHaveLength(0);
  });
});
