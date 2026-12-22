import { execFileSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

const [number, mode] = process.argv.slice(2)
if (!/^[1-9]\d{0,7}$/.test(number) || !['plan', 'deploy'].includes(mode)) {
  throw Error('Expected a numeric PR number and plan or deploy')
}
const dry = mode === 'plan'
const name = 'bvt-pr-' + number
function required(key: string) {
  const value = process.env[key]
  if (!value) throw Error('Missing ' + key)
  return value
}
const account = dry ? '' : required('CLOUDFLARE_ACCOUNT_ID')
const token = dry ? '' : required('CLOUDFLARE_API_TOKEN')

async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch('https://api.cloudflare.com/client/v4/accounts/' + account + path, {
    method: body ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + token, 'Content-Type':'application/json'},
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json() as { success: boolean; result: T }
  if (!res.ok || !data.success) throw Error('Preview API failed at ' + path + ' (' + res.status + ')')
  return data.result
}

const config = readFileSync('wrangler.jsonc','utf8')
const local = JSON.parse(config)
const settings = dry ? {} : {
  ACCESS_TEAM: required('PREVIEW_ACCESS_TEAM'),
  ACCESS_AUD: required('PREVIEW_ACCESS_AUD'),
  TURNSTILE_SITE_KEY: required('PREVIEW_SITE_KEY'),
}
const secrets = dry ? {} : {
  OWNER_EMAIL: required('PREVIEW_OWNER_EMAIL'),
  TURNSTILE_SECRET: required('PREVIEW_TURNSTILE_SECRET'),
  COOKIE_SECRET: createHmac('sha256',required('PREVIEW_COOKIE_KEY')).update(name).digest('hex'),
}
const subdomain = dry ? 'example' : (await api<{subdomain: string}>('/workers/subdomain')).subdomain
if (!/^[a-z0-9-]+$/.test(subdomain)) throw Error('Missing workers.dev subdomain')
const host = name + '.' + subdomain + '.workers.dev'
type Database = { name: string; uuid: string }
async function database() {
  const existing = await api<Database[]>('/d1/database?name=' + name)
  const db = existing.find(d => d.name === name) ?? await api<Database>('/d1/database', { name })
  if (db.name !== name || !db.uuid) throw Error('Unexpected D1 identity')
  return db.uuid
}
const id = dry ? '00000000-0000-0000-0000-000000000000' : await database()
const dir = '.wrangler/' + name
mkdirSync(dir, { recursive: true })
const file = dir + '/wrangler.json'
writeFileSync(file, JSON.stringify({
  name, main: '../../src/preview.ts', compatibility_date: local.compatibility_date,
  workers_dev: true, preview_urls: false,
  assets: { binding: 'ASSETS', directory: '../../dist', run_worker_first: true },
  vars: { PREVIEW_HOST: host, ...settings },
  d1_databases: [{ binding:'DB', database_name:name, database_id:id, migrations_dir:'../../drizzle' }],
  ratelimits: local.ratelimits.map((r: {name: string; simple: object}) =>
    ({ name:r.name, namespace_id:String(100000 + Number(number)), simple:r.simple })),
}))
function wrangler(...args: string[]) {
  execFileSync(resolve('node_modules/.bin/wrangler'), [...args,'--config',file], {stdio:'inherit'})
}
if (dry) {
  wrangler('deploy','--dry-run','--outdir',dir + '/bundle')
} else {
  wrangler('d1','migrations','apply','DB','--remote')
  const path = dir + '/secrets.json'
  writeFileSync(path, JSON.stringify(secrets), { mode:0o600, flag:'wx' })
  try {
    wrangler('deploy','--secrets-file',path)
  } finally {
    unlinkSync(path)
  }
  for (const route of ['/', '/api/total', '/admin', '/api/admin']) {
    const res = await fetch('https://' + host + route, { redirect:'manual' })
    const login = res.status === 302 && new URL(res.headers.get('location') || '',res.url).hostname ===
      settings.ACCESS_TEAM + '.cloudflareaccess.com'
    if (res.status !== 403 && !login) throw Error('Unexpected anonymous response for ' + route + ': ' + res.status)
  }
  console.log('Anonymous requests denied on https://' + host)
}
