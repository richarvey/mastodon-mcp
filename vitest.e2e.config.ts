import { defineConfig } from "vitest/config";

// End-to-end tests: they spawn the built server, so run `npm run build` first.
export default defineConfig({
  test: {
    include: ["test/e2e/**/*.e2e.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
