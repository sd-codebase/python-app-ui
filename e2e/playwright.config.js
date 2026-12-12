import { defineConfig, devices } from '@playwright/test';

// Admin panel against the LOCAL backend (run be/tools/reset.sh restore first: it makes the test admin).
export default defineConfig({
  testDir: './tests',
  outputDir: '../../tmp/admin-e2e-results',
  workers: 1,
  timeout: 60_000,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:5199', actionTimeout: 15_000, screenshot: 'only-on-failure' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 5199 --strictPort --host 127.0.0.1',
    cwd: '..',
    env: { VITE_API_BASE_URL: 'http://127.0.0.1:8100' },
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
