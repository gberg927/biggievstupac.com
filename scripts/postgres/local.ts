import { execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
const docker = (...args: string[]) => execFileSync('docker', args, {encoding:'utf8'}).trim()

export async function localPostgres() {
  const password = crypto.randomUUID()
  const container = docker('run', '--rm', '-d', '-p', '127.0.0.1::5432',
    '-e', 'POSTGRES_PASSWORD=' + password, '-e', 'POSTGRES_DB=poll_local',
    'postgres:17-alpine', '-c', 'timezone=America/New_York')
  const stop = () => docker('stop', '-t', '2', container)
  try {
    const address = docker('port', container, '5432/tcp')
    for (let i = 0; i < 60; i++) {
      const ready = docker('exec', container, 'sh', '-c', 'pg_isready -h 127.0.0.1 -U postgres || true')
      if (ready.includes('accepting connections')) {
        return { url: 'postgres://postgres:' + password + '@' + address + '/poll_local', stop }
      }
      await sleep(250)
    }
    throw Error('PostgreSQL did not start')
  } catch (error) {
    stop()
    throw error
  }
}
