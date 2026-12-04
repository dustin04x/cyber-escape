import { defineConfig } from '@playwright/test'

// The real web app against the real Rust API in simulated mode with the in-process store.
// Needs cargo. No account, key or network. Run: npm run test:fullstack
const API = 8097
const WEB = 4273

export default defineConfig({
  testDir: './tests/fullstack',
  timeout: 30_000,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${WEB}/`,
    channel: 'chrome',
    launchOptions: { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' },
  },
  webServer: [
    {
      command: 'cargo run --bin nuit-backend',
      cwd: '../backend',
      url: `http://127.0.0.1:${API}/api/status`,
      env: { PORT: String(API), AI_PROVIDER: 'mock', DATA_STORE: 'memory', GALLERY_SIGNING_SECRET: 'local-fullstack-test-only' },
      reuseExistingServer: false,
      timeout: 600_000,
    },
    {
      command: `npm run build && npx next start -H 127.0.0.1 -p ${WEB}`,
      url: `http://127.0.0.1:${WEB}/`,
      env: { BACKEND_URL: `http://127.0.0.1:${API}` },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
