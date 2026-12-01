import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

const artifacts = resolve(process.env.DEMO_ARTIFACT_DIR ?? 'artifacts/green');
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 1 : 3,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: resolve(artifacts, 'test-results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: resolve(artifacts, 'report'), open: 'never' }],
    ['json', { outputFile: resolve(artifacts, 'results.json') }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    // Keep the actual failing attempt, even with zero retries.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    locale: 'en-US',
    timezoneId: 'UTC',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium' } }],
  webServer: {
    command: 'npm run build && npm start',
    url: 'http://127.0.0.1:4173/health',
    // Never accidentally reuse a manual server with the wrong toggle/test mode.
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PORT: '4173',
      DEMO_TEST_MODE: '1',
      DEMO_CHECKOUT_REGRESSION: process.env.DEMO_CHECKOUT_REGRESSION ?? '0',
    },
  },
});
