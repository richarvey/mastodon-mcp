import { afterEach, describe, expect, it, vi } from "vitest";
import { MastodonApiError, MastodonClient } from "../../src/lib/mastodon-client.js";
import { INSTANCE, TOKEN, json, mockFetch } from "../helpers.js";

afterEach(() => vi.unstubAllGlobals());

const client = () => new MastodonClient({ instanceUrl: `${INSTANCE}//`, accessToken: TOKEN });

describe("MastodonClient", () => {
  it("strips trailing slashes from the instance URL", async () => {
    const requests = mockFetch();
    await client().get("/api/v1/thing");
    expect(requests[0].url.href).toBe(`${INSTANCE}/api/v1/thing`);
  });

  it("sends the bearer token and JSON content type", async () => {
    const requests = mockFetch();
    await client().post("/api/v1/thing", { a: 1 });
    expect(requests[0].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(requests[0].headers["Content-Type"]).toBe("application/json");
    expect(requests[0].body).toEqual({ a: 1 });
  });

  it("omits undefined query parameters and keeps false and 0", async () => {
    const requests = mockFetch();
    await client().get("/x", { a: undefined, b: false, c: 0, d: "s" });
    expect(requests[0].url.search).toBe("?b=false&c=0&d=s");
  });

  it("sends arrays as repeated key[] parameters", async () => {
    const requests = mockFetch();
    await client().get("/x", { types: ["mention", "quote"], limit: 2 });
    expect(decodeURIComponent(requests[0].url.search)).toBe("?types[]=mention&types[]=quote&limit=2");
  });

  it("leaves the URL bare when every parameter is undefined", async () => {
    const requests = mockFetch();
    await client().get("/x", { a: undefined });
    expect(requests[0].url.href).toBe(`${INSTANCE}/x`);
  });

  it("URL-encodes query values", async () => {
    const requests = mockFetch();
    await client().get("/x", { q: "a b&c=d" });
    expect(requests[0].url.searchParams.get("q")).toBe("a b&c=d");
    expect(requests[0].url.searchParams.size).toBe(1);
  });

  it.each([
    ["get", "GET"],
    ["post", "POST"],
    ["put", "PUT"],
    ["patch", "PATCH"],
    ["delete", "DELETE"],
  ] as const)("%s uses the %s method", async (fn, method) => {
    const requests = mockFetch();
    await client()[fn]("/x");
    expect(requests[0].method).toBe(method);
  });

  it("passes query parameters on delete", async () => {
    const requests = mockFetch();
    await client().delete("/x", { delete_media: true });
    expect(requests[0].url.search).toBe("?delete_media=true");
  });

  it("sends form data without forcing a content type", async () => {
    const requests = mockFetch();
    const form = new FormData();
    form.set("file", new Blob(["x"]), "a.png");
    await client().postForm("/api/v2/media", form);
    await client().patchForm("/api/v1/profile", form);
    expect(requests.map((r) => r.method)).toEqual(["POST", "PATCH"]);
    for (const r of requests) {
      expect(r.isForm).toBe(true);
      expect(r.headers["Content-Type"]).toBeUndefined();
      expect(r.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    }
  });

  it("throws MastodonApiError with status and body on failure", async () => {
    mockFetch(() => json({ error: "Record not found" }, 404));
    const err = (await client().get("/x").catch((e) => e)) as MastodonApiError;
    expect(err).toBeInstanceOf(MastodonApiError);
    expect(err.status).toBe(404);
    expect(err.body).toContain("Record not found");
    expect(err.message).toContain("404");
  });

  it("does not put the access token in error messages", async () => {
    mockFetch(() => json({ error: "The access token is invalid" }, 401));
    const err = (await client().get("/x").catch((e) => e)) as MastodonApiError;
    expect(err.message).not.toContain(TOKEN);
  });

  it.each([204, 202, 200])("returns an empty object for an empty %i response", async (status) => {
    mockFetch(() => new Response(null, { status }));
    await expect(client().post("/x")).resolves.toEqual({});
  });

  it("makes unauthenticated requests without an Authorization header", async () => {
    const requests = mockFetch(() => json({ client_id: "abc" }));
    const result = await MastodonClient.unauthenticated(`${INSTANCE}/`, "POST", "/api/v1/apps", { a: 1 });
    expect(result).toEqual({ client_id: "abc" });
    expect(requests[0].url.href).toBe(`${INSTANCE}/api/v1/apps`);
    expect(requests[0].headers.Authorization).toBeUndefined();
    expect(requests[0].body).toEqual({ a: 1 });
  });

  it("throws on a failed unauthenticated request", async () => {
    mockFetch(() => json({ error: "nope" }, 422));
    await expect(MastodonClient.unauthenticated(INSTANCE, "POST", "/x")).rejects.toBeInstanceOf(
      MastodonApiError,
    );
  });
});
