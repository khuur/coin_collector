import { defineConfig, devices } from '@playwright/test';

const PORT = 8099;

/** Preizkusi zgrajeno aplikacijo s pravim strežnikom: npm run build && npm run e2e */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  timeout: 45_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    serviceWorkers: 'block', // vklopljen je le v testih delovanja brez interneta
  },
  projects: [
    { name: 'telefon', use: devices['Pixel 7'], testIgnore: /desktop/ },
    { name: 'računalnik', use: devices['Desktop Chrome'], testMatch: /desktop/ },
  ],
  webServer: {
    command: 'node server/index.ts',
    port: PORT,
    env: { PORT: String(PORT), DATA_DIR: 'test-results/data' },
  },
});
