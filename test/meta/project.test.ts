/**
 * Consistency checks across the server, the package metadata and the docs.
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { Tool } from "@modelcontextprotocol/sdk/types.js";
import { SERVER_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from "../../src/server.js";
import { TOOL_ANNOTATIONS } from "../../src/lib/tool-annotations.js";
import { connect, storeWith } from "../helpers.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (file: string) => readFileSync(root + file, "utf8");
const pkg = JSON.parse(read("package.json"));
const lock = JSON.parse(read("package-lock.json"));

let tools: Tool[];
beforeAll(async () => {
  const client = await connect(storeWith("ric@mastodon.example"));
  tools = (await client.listTools()).tools;
});

describe("versions", () => {
  it("server, package.json and package-lock.json agree", () => {
    expect(SERVER_VERSION).toBe(pkg.version);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[""].version).toBe(pkg.version);
    expect(SERVER_NAME).toBe(Object.keys(pkg.bin)[0]);
  });

  it("the changelog has an entry for the current version", () => {
    expect(read("CHANGELOG.md")).toContain(`## [${pkg.version}]`);
  });

  it("the server reports its name and version to clients", async () => {
    const client = await connect(storeWith());
    expect(client.getServerVersion()).toMatchObject({ name: SERVER_NAME, version: pkg.version });
    expect(client.getInstructions()).toBe(SERVER_INSTRUCTIONS);
  });
});

describe("tools", () => {
  it("are uniquely named with the mastodon_ prefix", () => {
    const names = tools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^mastodon_[a-z]+(_[a-z]+)*$/);
  });

  it("all have a description and describe every parameter", () => {
    for (const tool of tools) {
      expect(tool.description?.length, tool.name).toBeGreaterThan(10);
      const props = (tool.inputSchema.properties ?? {}) as Record<string, { description?: string }>;
      for (const [param, schema] of Object.entries(props)) {
        expect(schema.description, `${tool.name}.${param}`).toBeTruthy();
      }
    }
  });

  it("all take an optional account, except the ones that manage accounts", () => {
    const accountless = ["mastodon_add_account", "mastodon_complete_auth", "mastodon_list_accounts"];
    for (const tool of tools) {
      const props = tool.inputSchema.properties ?? {};
      const required = tool.inputSchema.required ?? [];
      if (accountless.includes(tool.name)) {
        expect(props, tool.name).not.toHaveProperty("account");
      } else if (tool.name === "mastodon_remove_account") {
        expect(required, tool.name).toContain("account");
      } else {
        expect(props, tool.name).toHaveProperty("account");
        expect(required, tool.name).not.toContain("account");
      }
    }
  });
});

describe("tool annotations", () => {
  /** HTTP methods each tool's handler calls on the Mastodon client, read from the source. */
  const methodsByTool = (): Map<string, Set<string>> => {
    const found = new Map<string, Set<string>>();
    for (const file of SERVER_SOURCE_TOOLS()) {
      for (const part of read(file).split(/server\.tool\(\s*"/).slice(1)) {
        const name = part.slice(0, part.indexOf('"'));
        found.set(name, new Set([...part.matchAll(/client\.(get|post|put|patch|delete)\w*/g)].map((m) => m[1])));
      }
    }
    return found;
  };

  it("gives every tool a title and all the behaviour hints", () => {
    for (const tool of tools) {
      expect(tool.title, tool.name).toBeTruthy();
      expect(tool.annotations?.title, tool.name).toBe(tool.title);
      expect(typeof tool.annotations?.readOnlyHint, tool.name).toBe("boolean");
      expect(typeof tool.annotations?.openWorldHint, tool.name).toBe("boolean");
      if (!tool.annotations?.readOnlyHint) {
        expect(typeof tool.annotations?.destructiveHint, tool.name).toBe("boolean");
        expect(typeof tool.annotations?.idempotentHint, tool.name).toBe("boolean");
      }
    }
  });

  it("has an entry for every tool and none for tools that do not exist", () => {
    expect(Object.keys(TOOL_ANNOTATIONS).sort()).toEqual(tools.map((t) => t.name).sort());
  });

  it("marks a tool read-only only if it makes nothing but GET requests", () => {
    const methods = methodsByTool();
    for (const tool of tools) {
      if (!tool.annotations?.readOnlyHint) continue;
      for (const method of methods.get(tool.name) ?? []) expect(method, tool.name).toBe("get");
    }
  });

  it("marks every tool that only makes GET requests read-only, except finishing sign-in", () => {
    const methods = methodsByTool();
    for (const tool of tools) {
      const used = [...(methods.get(tool.name) ?? [])];
      if (used.length > 0 && used.every((m) => m === "get") && tool.name !== "mastodon_complete_auth") {
        expect(tool.annotations?.readOnlyHint, tool.name).toBe(true);
      }
    }
  });

  it("marks deleting, clearing and cancelling as destructive, and creating as not idempotent", () => {
    for (const tool of tools) {
      if (/_(delete|clear|cancel|remove_account)/.test(tool.name)) expect(tool.annotations?.destructiveHint, tool.name).toBe(true);
      if (/_(create|upload)_/.test(tool.name)) expect(tool.annotations?.idempotentHint, tool.name).toBe(false);
    }
  });

  it("only mastodon_list_accounts works without contacting an instance", () => {
    expect(tools.filter((t) => t.annotations?.openWorldHint === false).map((t) => t.name)).toEqual(["mastodon_list_accounts"]);
  });
});

describe("README", () => {
  const readme = read("README.md");
  const documented = [...new Set(readme.match(/mastodon_[a-z_]+/g))].sort();

  it("documents every tool and nothing that does not exist", () => {
    expect(documented).toEqual(tools.map((t) => t.name).sort());
  });

  it("states the right number of tools", () => {
    const counts = [...readme.matchAll(/\b(\d+) tools\b/g)].map((m) => Number(m[1]));
    expect(counts.length).toBeGreaterThan(0);
    for (const count of counts) expect(count).toBe(tools.length);
  });

  it("links only to files that exist", () => {
    const links = [...readme.matchAll(/(?:\]\(|src(?:set)?=")([^)"#:]+)[)"]/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(existsSync(root + link), link).toBe(true);
  });
});

describe("server.json (MCP Registry listing)", () => {
  const server = JSON.parse(read("server.json"));

  it("names the npm package and version being released", () => {
    expect(server.name).toBe(pkg.mcpName);
    expect(server.version).toBe(pkg.version);
    expect(server.packages).toEqual([
      { registryType: "npm", identifier: pkg.name, version: pkg.version, transport: { type: "stdio" } },
    ]);
  });

  it("lives in the GitHub namespace the release workflow can log in to", () => {
    expect(server.name).toMatch(/^io\.github\.richarvey\//);
    expect(server.repository).toEqual({ url: "https://github.com/richarvey/mastodon-mcp", source: "github" });
  });

  it("has a description within the registry's 100 characters and the right tool count", () => {
    expect(server.description.length).toBeLessThanOrEqual(100);
    for (const [, count] of server.description.matchAll(/\b(\d+) tools\b/g)) expect(Number(count)).toBe(tools.length);
  });
});

describe("glama.json (Glama directory ownership)", () => {
  it("names the owner of the GitHub repo as a maintainer", () => {
    const glama = JSON.parse(read("glama.json"));
    expect(glama.$schema).toBe("https://glama.ai/mcp/schemas/server.json");
    const owner = new URL(pkg.repository.url.replace(/^git\+/, "")).pathname.split("/")[1];
    expect(glama.maintainers).toContain(owner);
  });
});

describe("package.json", () => {
  it("is set up as an ES module with a CLI entry point", () => {
    expect(pkg.type).toBe("module");
    expect(pkg.bin).toEqual({ "mastodon-mcp": "dist/index.js" });
    expect(pkg.main).toBe("dist/index.js");
    expect(read("src/index.ts").startsWith("#!/usr/bin/env node\n")).toBe(true);
  });

  it("publishes only built output and docs", () => {
    expect(pkg.files).toContain("dist");
    for (const entry of pkg.files) expect(entry).not.toMatch(/^(src|test|scripts|\.forgejo|openspec)/);
  });

  it("publishes publicly as @ric_/mastodon-mcp, with provenance pointing at the GitHub mirror", () => {
    expect(pkg.name).toBe("@ric_/mastodon-mcp");
    expect(pkg.publishConfig).toEqual({ access: "public" });
    // npm checks provenance against this: it must name the repo the publish workflow runs in.
    expect(pkg.repository.url).toBe("git+https://github.com/richarvey/mastodon-mcp.git");
  });

  it("builds before publishing", () => {
    expect(pkg.scripts.prepublishOnly).toMatch(/build/);
  });

  it("declares every package the source imports", () => {
    const declared = Object.keys(pkg.dependencies);
    const imported = new Set<string>();
    const sources = ["index", "cli", "server", "auth/store", "lib/mastodon-client", "lib/account-resolver", "lib/tool-result"];
    const toolFiles = SERVER_SOURCE_TOOLS();
    for (const file of [...sources.map((s) => `src/${s}.ts`), ...toolFiles]) {
      for (const [, spec] of read(file).matchAll(/from "([^".][^"]*)"/g)) {
        if (spec.startsWith("node:")) continue;
        imported.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
      }
    }
    expect([...imported].sort()).toEqual(declared.sort());
  });
});

function SERVER_SOURCE_TOOLS(): string[] {
  return [...read("src/server.ts").matchAll(/from "\.\/tools\/([a-z-]+)\.js"/g)].map((m) => `src/tools/${m[1]}.ts`);
}
