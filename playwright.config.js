import { defineConfig } from '@playwright/test';
import process from 'node:process';

const backend = process.env.TASKFLOW_BACKEND_DIR;
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:5178', browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: [
    ...(backend ? [{command: 'npm run dev:teste', cwd: backend, url:'http://127.0.0.1:3018/'}] : []),
    {command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5178 --strictPort',
      url:'http://127.0.0.1:5178', env:{VITE_API_URL:'http://127.0.0.1:3018'}},
  ],
});
