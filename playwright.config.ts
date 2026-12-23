import { defineConfig } from '@playwright/test'
const isolated = process.env.TOOLGUARD_E2E === '1'
const baseURL = 'http://127.0.0.1:' + (isolated ? '3002' : '3000')
export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 100000,
  expect: { timeout: 15000 },
  outputDir: '../local/reports/playwright',
  reporter: [['list'], ['json', { outputFile: '../local/reports/browser.json' }]],
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    screenshot: 'off',
    trace: 'off',
  },
})
