import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:8791'
export default defineConfig({
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL },
  webServer: { command: 'npm run build && tsx scripts/preview.ts && npm run migrate -- --persist-to .wrangler/tests && wrangler d1 execute DB --local --persist-to .wrangler/tests --file scripts/stats-fixtures.sql && wrangler dev --local --persist-to .wrangler/tests --var LOCAL_PREVIEW:yes --assets .preview --port 8791', url: baseURL + '/api/health', timeout: 90000 },
})
