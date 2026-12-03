#!/usr/bin/env node
// Packaging check: build the tarball `npm publish` would upload, verify what is
// in it, install it into an empty project the way a user would, and start the
// installed `mastodon-mcp` command to confirm it speaks MCP.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "mastodon-mcp-pack-"));
const npm = (args, cwd) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const fail = (message) => {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
};

try {
  // 1. Pack. --ignore-scripts: the caller has already built dist/.
  if (!existsSync(join(root, "dist", "index.js"))) throw new Error("dist/index.js is missing: run `npm run build` first");
  const [packed] = JSON.parse(npm(["pack", "--json", "--ignore-scripts", "--pack-destination", work], root));
  const files = packed.files.map((f) => f.path);
  console.log(`packed ${packed.filename}: ${files.length} files, ${packed.size} bytes`);

  // 2. Contents: everything needed, nothing private.
  for (const needed of ["package.json", "README.md", "LICENSE", "CHANGELOG.md", "dist/index.js", "dist/cli.js", "dist/server.js", "assets/logo-light.svg", "assets/logo-dark.svg"]) {
    if (!files.includes(needed)) fail(`tarball is missing ${needed}`);
  }
  const forbidden = /^(src|test|scripts|openspec|coverage|node_modules|\.forgejo|\.claude|\.git)\/|\.test\.|(^|\/)\.env|accounts\.json$|\.tgz$/;
  for (const file of files) {
    if (forbidden.test(file)) fail(`tarball should not contain ${file}`);
  }
  if (packed.size > 200_000) fail(`tarball is unexpectedly large: ${packed.size} bytes`);

  // 3. Install into an empty project, as a user would.
  const project = join(work, "project");
  execFileSync("mkdir", ["-p", project]);
  writeFileSync(join(project, "package.json"), JSON.stringify({ name: "smoke", private: true }));
  npm(["install", "--no-audit", "--no-fund", "--omit=dev", join(work, packed.filename)], project);

  const installed = JSON.parse(readFileSync(join(project, "node_modules", pkg.name, "package.json"), "utf8"));
  if (installed.version !== pkg.version) fail(`installed version ${installed.version}, expected ${pkg.version}`);
  const bin = join(project, "node_modules", ".bin", "mastodon-mcp");
  if (!existsSync(bin)) fail("the mastodon-mcp command was not installed");

  // 4. Run the installed command and talk MCP to it, using the SDK it was installed with.
  const sdk = join(project, "node_modules", "@modelcontextprotocol", "sdk", "dist", "esm", "client");
  const { Client } = await import(pathToFileURL(join(sdk, "index.js")).href);
  const { StdioClientTransport } = await import(pathToFileURL(join(sdk, "stdio.js")).href);
  const home = join(work, "home");
  execFileSync("mkdir", ["-p", home]);
  const client = new Client({ name: "package-smoke", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({ command: bin, args: [], env: { ...process.env, HOME: home, USERPROFILE: home }, stderr: "ignore" }),
  );
  const server = client.getServerVersion();
  const { tools } = await client.listTools();
  await client.close();
  if (server?.name !== pkg.name || server?.version !== pkg.version) fail(`server identified as ${JSON.stringify(server)}`);
  if (tools.length < 90) fail(`only ${tools.length} tools listed`);
  console.log(`installed ${pkg.name}@${installed.version} runs and lists ${tools.length} tools`);
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (process.exitCode) console.error("package smoke test failed");
else console.log("package smoke test passed");
