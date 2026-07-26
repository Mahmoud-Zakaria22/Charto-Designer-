import { defineConfig } from "@playwright/test";

export default defineConfig({
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.001,
    },
  },
  fullyParallel: false,
  outputDir: "../../node_modules/.cache/charto-playwright",
  reporter: "line",
  testDir: "./tests/visual",
  use: {
    baseURL: "http://127.0.0.1:3100",
    browserName: "chromium",
    channel: "chrome",
    colorScheme: "light",
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer:
    process.env.CHARTO_EXTERNAL_WEB_SERVER === "1"
      ? undefined
      : {
          command:
            "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100",
          reuseExistingServer: false,
          timeout: 120_000,
          url: "http://127.0.0.1:3100",
        },
});
