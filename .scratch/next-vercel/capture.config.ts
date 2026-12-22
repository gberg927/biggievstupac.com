import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'

const baseURL = 'http://127.0.0.1:8792'
const db = mkdtempSync('.wrangler/baseline-')
export default defineConfig({
  testMatch: '**/capture.ts',
  use: { baseURL },
  webServer: {
    cwd: resolve('.'),
    command: `npm run build && npm run migrate -- --persist-to ${db} && wrangler d1 execute DB --local --persist-to ${db} --file scripts/stats-fixtures.sql && wrangler dev --local --persist-to ${db} --var LOCAL_PREVIEW:yes --assets dist --port 8792`,
    url: baseURL + '/api/health',
    timeout: 90000,
  },
})
