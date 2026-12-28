import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}", "worker/**/*.test.ts"],
    coverage: { provider: "v8", include: ["src/lib/**", "cli/**", "worker/src/**"] },
  },
});
