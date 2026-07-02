import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    testTimeout: 20000,
    hookTimeout: 20000,
    // Test files share one real Postgres instance and truncate tables in
    // beforeEach, so they must not run concurrently against each other.
    fileParallelism: false,
  },
});
