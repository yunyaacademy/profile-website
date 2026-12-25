import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:38134',
    channel: process.env.CHROME_CHANNEL || undefined,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    viewport: { width: 1440, height: 840 },
  },
  webServer: [
    {
      cwd: '../backend',
      command: '.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 38135',
      env: { ALLOWED_ORIGINS: 'http://127.0.0.1:38134' },
      url: 'http://127.0.0.1:38135/api/openapi.json',
    },
    {
      command: 'npm run build && python3 -m http.server 38134 --bind 127.0.0.1 --directory out-test',
      env: {
        PLAYWRIGHT_BUILD: '1',
        NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:38135',
      },
      url: 'http://127.0.0.1:38134',
      stderr: 'ignore',
      timeout: 120_000,
    },
  ],
});
