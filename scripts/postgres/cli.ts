import { connect } from '../../src/postgres/db'
import { run } from './operations'

const [task, ...extra] = process.argv.slice(2)
if (extra.length || (task !== 'migrate' && task !== 'fixtures' && task !== 'rebuild')) {
  throw Error('Expected migrate, fixtures or rebuild')
}
const url = process.env.DATABASE_URL_UNPOOLED
if (!url) throw Error('Set DATABASE_URL_UNPOOLED explicitly')
const target = new URL(url)
if (target.hostname.endsWith('.neon.tech') && target.hostname.includes('-pooler.')) {
  throw Error('Maintenance requires a direct Neon endpoint')
}
if (task === 'fixtures' && (process.env.NODE_ENV === 'production' ||
    target.hostname !== '127.0.0.1' || target.pathname !== '/poll_local' || target.search)) {
  throw Error('Refusing unsafe fixture target')
}
const db = connect(url)
try {
  await run(db, task)
} finally {
  await db.$client.end()
}
