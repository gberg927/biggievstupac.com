import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { connect } from '../src/postgres/db'
import { localPostgres } from './postgres/local'
import { run } from './postgres/operations'

const [mode, port] = process.argv.slice(2)
if (!['dev', 'stats', 'portraits', 'test'].includes(mode) || !/^\d+$/.test(port)) throw Error('Invalid local server')
const host = '127.0.0.1'
const container = await localPostgres()
const photos = createServer((req, res) => {
  if (req.url !== '/biggie.jpg' && req.url !== '/tupac.jpg') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'image/jpeg' })
  res.end(readFileSync('img' + req.url))
})
try {
  const db = connect(container.url)
  try {
    await run(db, 'migrate')
    if (mode === 'stats' || mode === 'test') await run(db, 'fixtures')
  } finally {
    await db.$client.end()
  }
  let portraits = ''
  if (mode === 'stats' || mode === 'portraits') {
    photos.listen(0, host)
    await once(photos, 'listening')
    const address = photos.address()
    if (address && typeof address !== 'string') portraits = 'http://' + host + ':' + address.port
  }
  const server = spawn('next', [mode === 'test' ? 'start' : 'dev', '-H', host, '-p', port], {
    stdio: 'inherit',
    env: {
      ...process.env, LOCAL_PREVIEW: 'yes', POLL_ORIGIN: 'http://' + host + ':' + port,
      DATABASE_URL: container.url, COOKIE_SECRET: crypto.randomUUID(), LOCAL_PORTRAITS: portraits,
    },
  })
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.kill(signal))
  const [code] = await once(server, 'exit')
  process.exitCode = code ?? 0
} finally {
  photos.close()
  container.stop()
}
