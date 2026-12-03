import { defineConfig } from "vitest/config";

// Unit and tool tests. End-to-end tests have their own config (vitest.e2e.config.ts).
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/e2e/**"],
    setupFiles: ["test/setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // index.ts only calls main(); main() itself is exercised by the end-to-end tests.
      exclude: ["src/index.ts"],
      reporter: ["text", "html", "json-summary"],
      reportsDirectory: "coverage",
      // The run fails if coverage drops below these. cli.ts's main() pulls the
      // totals down: it is covered by the end-to-end tests, which spawn the
      // built server and so are not measured here.
      thresholds: { statements: 90, lines: 90, functions: 90, branches: 55 },
    },
  },
});
