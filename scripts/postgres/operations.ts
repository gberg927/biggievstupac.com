import { readFileSync } from 'node:fs'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { connect } from '../../src/postgres/db'

export async function run(db: ReturnType<typeof connect>, task: 'migrate' | 'fixtures' | 'rebuild') {
  if (task === 'migrate') {
    return migrate(db, { migrationsFolder: 'drizzle-postgres' })
  }
  const sql = readFileSync(new URL(task + '.sql', import.meta.url), 'utf8')
  await db.$client.begin('isolation level read committed', async tx => {
    await tx.unsafe(sql).simple()
  })
}
