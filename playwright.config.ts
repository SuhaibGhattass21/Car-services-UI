import { defineConfig, devices } from '@playwright/test';

const port = 3100;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // One production server and one browser per worker: a few workers finish sooner than many on a machine that swaps.
  workers: process.env.CI ? undefined : 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'line',
  // Pages are served by one production server shared by every worker; give each assertion time to see its page.
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    // A press that finds nothing fails in seconds and says what it looked for, not when the whole test runs out.
    actionTimeout: 20_000,
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: `pnpm build && pnpm start -p ${port}`,
    url: `http://localhost:${port}/identity`,
    env: { NEXT_PUBLIC_API_MOCK: '1' },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
