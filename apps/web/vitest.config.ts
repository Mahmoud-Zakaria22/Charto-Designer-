import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./test/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "jsdom",
    exclude: [
      "**/*.integration.test.ts",
      "tests/visual/**",
      "node_modules/**",
      "../../node_modules/**",
    ],
    include: [
      "app/**/*.test.ts",
      "app/**/*.test.tsx",
      "features/**/*.test.ts",
      "features/**/*.test.tsx",
      "lib/**/*.test.ts",
      "lib/**/*.test.tsx",
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
    ],
    setupFiles: ["./vitest.setup.ts"],
  },
});
