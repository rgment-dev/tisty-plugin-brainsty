import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "jsdom", setupFiles: "./tests/page.ts", include: ["tests/*.test.ts"], env: { TZ: "UTC" }, testTimeout: 30_000 },
});
