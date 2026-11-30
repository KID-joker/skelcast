import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  testMatch: "*.spec.ts",
  fullyParallel: true,
  use: {
    browserName: "chromium",
    ...(process.env.SKELCAST_BROWSER_CHANNEL ? { channel: process.env.SKELCAST_BROWSER_CHANNEL } : {}),
    viewport: { width: 1000, height: 800 },
    colorScheme: "light",
  },
});
