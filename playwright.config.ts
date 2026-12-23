import { defineConfig } from '@playwright/test'

// BASE_URL=https://... runs the same tests against a deployed site
const live = process.env.BASE_URL

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts', // not *.test.ts, which Vitest would pick up
  fullyParallel: true,
  use: {
    baseURL: live ?? 'http://localhost:3218',
    channel: 'chrome', // your installed Google Chrome, in a fresh profile
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  // Builds and serves the production version
  webServer: live
    ? undefined
    : { command: 'npm run build && npm run start -- --port 3218', url: 'http://localhost:3218', timeout: 180_000 },
})
