import { defineConfig, devices } from '@playwright/test';
import base from '../../playwright.config';

const PORT = 4310;

/**
 * La app instalada, sin conexión: build de producción con el service worker (pero con la demo en
 * memoria, nunca Firebase) servido con las cabeceras de netlify.toml.
 *
 * npm run e2e:offline
 */
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: /offline\.spec\.ts/,
  testIgnore: [],
  outputDir: '../.results/offline',
  timeout: 90_000,
  use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: 'offline',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `npx ng build --configuration production,offline && node e2e/offline/serve.mjs dist/offline/browser ${PORT}`,
    cwd: '../..',
    url: `http://localhost:${PORT}`,
    // Siempre un build nuevo: uno viejo daría por buena una versión que ya no es
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
