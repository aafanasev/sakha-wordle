import { defineConfig, devices } from '@playwright/test'

// The day's word changes at local midnight, so the browsers and the tests,
// which work out the day's word themselves, use the same time zone.
const TIME_ZONE = 'Asia/Yakutsk'
process.env.TZ = TIME_ZONE

const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list']],
  // The board reveals a row letter by letter, then shows alerts for 2 s.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    timezoneId: TIME_ZONE,
    trace: 'on-first-retry',
  },
  projects: [
    // The full Chromium: the smaller headless build refuses notifications.
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
    {
      name: 'mobile-android',
      use: { ...devices['Pixel 7'], channel: 'chromium' },
    },
    { name: 'mobile-ios', use: { ...devices['iPhone 14'] } },
    // The narrowest phone in use: the 6-letter row and the keyboard must fit.
    { name: 'mobile-ios-small', use: { ...devices['iPhone SE (3rd gen)'] } },
  ],
  // Serves the production build: run `npm run build` first.
  webServer: {
    command: `node e2e/server.js ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
})
