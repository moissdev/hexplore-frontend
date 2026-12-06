import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit tests for lib/ in a Node environment (02-tecnico.md §8.2; D31).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
