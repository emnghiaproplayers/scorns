import { defineConfig } from '@playwright/test';

// The tests drive a running website: start `pnpm dev` (web and API, with a seeded database) first.
// Set E2E_BASE_URL to aim at another address, for example a preview deployment.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    // Locally the installed Chrome is used, so no browser download is needed. CI installs Chromium.
    channel: process.env.CI ? undefined : 'chrome',
    trace: 'retain-on-failure',
  },
});
