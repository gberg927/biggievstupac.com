import { execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { connect, recordVote } from '../src/postgres/db'
import { geography, history, tally, votes } from '../src/postgres/schema'
import { run } from '../scripts/postgres/operations'
import { regions } from '../src/stats'

const docker = (...args: string[]) => execFileSync('docker', args, {encoding:'utf8'}).trim()
let container: string
let db: ReturnType<typeof connect>

beforeAll(async () => {
  const password = crypto.randomUUID()
  container = docker('run', '--rm', '-d', '-p', '127.0.0.1::5432',
    '-e', 'POSTGRES_PASSWORD=' + password, '-e', 'POSTGRES_DB=poll_local',
    'postgres:17-alpine', '-c', 'timezone=America/New_York')
  const address = docker('port', container, '5432/tcp')
  for (let i = 0; i < 60; i++) {
    if (docker('inspect', '-f', '{{.State.Running}}', container) !== 'true') throw Error('Postgres exited')
    if (docker('exec', container, 'sh', '-c', 'pg_isready -h 127.0.0.1 -U postgres || true').includes('accepting connections')) break
    await sleep(250)
  }
  db = connect('postgres://postgres:' + password + '@' + address + '/poll_local')
  await run(db, 'migrate')
  await run(db, 'migrate')
}, 120000)

afterAll(async () => {
  try {
    await db?.$client.end({timeout: 2})
  } finally {
    if (container) docker('stop', '-t', '2', container)
  }
}, 15000)

beforeEach(async () => {
  await db.$client`TRUNCATE votes`
  await run(db, 'rebuild')
})

async function snapshot() {
  return {
    tally: await db.select().from(tally).orderBy(tally.artist),
    geography: await db.select().from(geography).orderBy(geography.location),
    history: await db.select().from(history).orderBy(history.hour),
  }
}

const sample = {
  voterId:'same', artist:'tupac', createdAt:new Date('2026-01-01T00:00:00Z'),
  country:'US', region:'CA',
} as const

test('conflicting submissions and retries return the one stored artist', async () => {
  const attempts = Array.from({length:16}, (_, i) => recordVote(db, {
    ...sample, id:String(i), artist: i % 2 ? 'biggie' : 'tupac',
  }))
  const results = await Promise.all(attempts)
  const rows = await db.select().from(votes)
  expect(rows).toHaveLength(1)
  expect(results).toEqual(Array(16).fill(rows[0].artist))
  const counts = await snapshot()
  expect(counts.tally.map(row => row.count).sort()).toEqual([0, 1])
  expect(counts.tally.find(row => row.artist === rows[0].artist)?.count).toBe(1)
  expect(counts.geography.map(row => row.location)).toEqual(['US', 'US-CA'])
  for (const row of [...counts.geography, ...counts.history]) expect(row.tupac + row.biggie).toBe(1)
  expect(counts.history).toHaveLength(1)
})

test('rollback removes the vote and every counter increment', async () => {
  const empty = await snapshot()
  expect(empty.tally.map(row => row.count)).toEqual([0,0])
  await expect(db.transaction(async tx => {
    await tx.insert(votes).values({...sample, id:'abort'})
    expect(await tx.select().from(history)).toHaveLength(1)
    throw Error('abort vote')
  })).rejects.toThrow('abort vote')
  expect(await db.select().from(votes)).toEqual([])
  expect(await snapshot()).toEqual(empty)
})

test('UTC hour boundary, late arrivals and missing geography', async () => {
  const epoch = sample.createdAt.getTime()/1000
  for (const offset of [1800, -0.001, 0]) {
    await recordVote(db, { id:String(offset), voterId:String(offset), artist:'biggie',
      createdAt:new Date((epoch + offset)*1000) })
  }
  const counts = await snapshot()
  expect(counts.history).toEqual([
    {hour:epoch/3600-1, firstVote:epoch-1, tupac:0, biggie:1},
    {hour:epoch/3600, firstVote:epoch, tupac:0, biggie:2},
  ])
  expect(regions(counts.geography).unknown).toBe(3)
  await run(db, 'rebuild')
  expect(await snapshot()).toEqual(counts)
})

test('fixtures are repeatable and repair drops stale counter rows', async () => {
  await run(db, 'fixtures')
  await run(db, 'fixtures')
  const before = await snapshot()
  const original = await db.select().from(votes).orderBy(votes.id)
  expect(original).toHaveLength(65)
  expect(before.tally).toContainEqual({artist:'tupac',count:27})
  const {groups,unknown} = regions(before.geography)
  expect(unknown).toBe(6)
  expect(groups).toContainEqual({location:'CA',total:9})
  expect(groups).toContainEqual({location:'FR',total:10,split:{tupac:3,biggie:7}})
  await db.$client`UPDATE tally SET count=999`
  await db.$client`INSERT INTO geography(location) VALUES ('stale')`
  await db.$client`DELETE FROM history`
  await run(db, 'rebuild')
  expect(await snapshot()).toEqual(before)
  expect(await db.select().from(votes).orderBy(votes.id)).toEqual(original)
})

test('a failed rebuild preserves the last committed counters', async () => {
  await recordVote(db, {...sample, id:'original'})
  const before = await snapshot()
  await db.$client`ALTER TABLE history ADD CONSTRAINT fail_repair CHECK (false) NOT VALID`
  try {
    await expect(run(db, 'rebuild')).rejects.toMatchObject({code:'23514'})
    expect(await snapshot()).toEqual(before)
  } finally {
    await db.$client`ALTER TABLE history DROP CONSTRAINT fail_repair`
  }
})
