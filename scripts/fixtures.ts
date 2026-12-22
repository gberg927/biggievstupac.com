import { execFileSync } from 'node:child_process'

const [target, ...extra] = process.argv.slice(2)
if (process.env.NODE_ENV === 'production' || extra.length ||
    (target !== 'local' && target !== 'preview')) {
  throw new Error('Refusing unsafe fixture target')
}
const flags = ['--local']
if (target === 'preview') flags.push('--persist-to', '.wrangler/preview')
function run(...args: string[]) {
  execFileSync('wrangler', ['d1', ...args, ...flags], { stdio: 'inherit' })
}
run('migrations', 'apply', 'DB')
run('execute', 'DB', '--command', `INSERT OR IGNORE INTO votes
  (id, voter_id, artist, created_at) VALUES
  ('sample-1','demo-1','tupac',1700000000),
  ('sample-2','demo-2','biggie',1700000300)`)
run('execute', 'DB', '--file', 'scripts/stats-fixtures.sql')
