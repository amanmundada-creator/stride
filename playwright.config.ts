import { defineConfig, devices } from '@playwright/test'

// End-to-end tests run against the Vite dev server on its own port. The coach
// server isn't started, so the coach note uses the rule-based fallback, which
// is exactly what a student without a connection sees.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5199', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'npx vite --port 5199 --strictPort --bypass-lock', url: 'http://localhost:5199', reuseExistingServer: false, timeout: 60_000 },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
})
