#!/usr/bin/env node
// Supply-chain check on package-lock.json: every dependency must come from the
// public npm registry over HTTPS and carry a SHA-512 integrity hash. A lockfile
// entry pointing at a git URL, a tarball on another host or a local path fails.
import { readFileSync } from "node:fs";

const REGISTRY = "https://registry.npmjs.org/";
const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));

if (lock.lockfileVersion < 2) {
  console.error(`package-lock.json is lockfileVersion ${lock.lockfileVersion}; expected 2 or newer.`);
  process.exit(1);
}

const problems = [];
let checked = 0;
for (const [path, entry] of Object.entries(lock.packages)) {
  if (path === "" || entry.link) continue;
  checked++;
  if (!entry.resolved) problems.push(`${path}: no resolved URL`);
  else if (!entry.resolved.startsWith(REGISTRY)) problems.push(`${path}: resolved from ${entry.resolved}`);
  if (!entry.integrity) problems.push(`${path}: no integrity hash`);
  else if (!entry.integrity.startsWith("sha512-")) problems.push(`${path}: weak integrity hash ${entry.integrity.split("-")[0]}`);
}

if (problems.length > 0) {
  console.error(`package-lock.json has ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`package-lock.json: ${checked} packages, all from ${REGISTRY} with sha512 integrity.`);
