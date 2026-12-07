import { defineConfig, devices } from '@playwright/test';

/**
 * E2E sobre los artefactos de producción (build + preview de los 4 despliegues),
 * que es exactamente cómo se integrarían en un ambiente real.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    // Opcional: usar un Chrome/Chromium ya instalado (PW_CHROMIUM_PATH=/ruta/chrome npm run e2e)
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:5176/remoteEntry.js',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
