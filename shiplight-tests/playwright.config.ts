import { defineConfig, shiplightConfig } from 'shiplight';

const port = Number(process.env.PASEO_TEST_PORT ?? 17900);

export default defineConfig({
  ...shiplightConfig(),
  testDir: './tests',
  testMatch: ['**/*.yaml.spec.ts'],
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  use: {
    baseURL: `http://localhost:${port}`,
    headless: true,
    viewport: { width: 1280, height: 720 },
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node paseo/start.mjs',
    url: `http://127.0.0.1:${port + 1}`,
    timeout: 90_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 15_000 },
  },
});
