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
  webServer: {
    command: 'python3 -m http.server 38134 --bind 127.0.0.1 --directory out',
    url: 'http://127.0.0.1:38134',
    stderr: 'ignore',
  },
});
