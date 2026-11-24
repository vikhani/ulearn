import { defineConfig, devices } from '@playwright/test'
import { loadRepoEnv } from './tests/support/env'

loadRepoEnv()

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  // The app is single-user (interim Basic auth), so specs share one account's data and must run
  // serially: a course created by one spec would otherwise leak into another's list assertions.
  fullyParallel: false,
  workers: 1,
  globalTimeout: 30 * 60 * 1000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    viewport: { width: 1366, height: 768 },
  },

  // NB: only chromium will run in Docker (arm64).
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
