import { defineConfig, type Project } from '@playwright/test'
const desktop = { width: 1440, height: 900 }
const mobile = { width: 844, height: 390 }
const extra: Project[] = process.env.CROSS_BROWSER
  ? [
      {
        name: 'firefox',
        use: { browserName: 'firefox', viewport: desktop },
      },
      {
        name: 'webkit',
        use: { browserName: 'webkit', viewport: mobile, isMobile: true, hasTouch: true },
      },
    ]
  : []
const url = process.env.TEST_URL ?? 'http://127.0.0.1:4187'
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: url,
    locale: 'vi-VN',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 6500,
  },
  timeout: 60000,
  expect: { timeout: 8500 },
  reporter: 'list',
  workers: 2,
  forbidOnly: true,
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: desktop } },
    {
      name: 'landscape',
      use: { browserName: 'chromium', viewport: mobile, hasTouch: true, isMobile: true },
    },
    ...extra,
  ],
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4187 --strictPort --bypass-lock',
        url,
        reuseExistingServer: false,
        timeout: 30000,
      },
})
