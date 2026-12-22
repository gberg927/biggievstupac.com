import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:8791'
export default defineConfig({
  testMatch: '**/smoke.spec.ts',
  use: { baseURL },
  webServer: { command: 'npm run dev -- --port 8791', url: baseURL + '/api/health', timeout: 90000 },
})
