import { defineConfig } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  // tests/e2e covers the replaced museum screens. It is kept on disk, retired from the run.
  testDir: './tests/game-e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    // The system Chrome is used so no browser download is needed.
    channel: 'chrome',
    launchOptions: { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' },
  },
  webServer: {
    command: `npm run build && npx next start -H 127.0.0.1 -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
