import { primaryKey, bigint, index, pgEnum, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const artist = pgEnum('artist', ['tupac', 'biggie'])
const counter = (name: string) => bigint(name, { mode: 'number' }).notNull().default(0)

export const votes = pgTable('votes', {
  id: text('id').primaryKey(),
  voterId: text('voter_id').notNull().unique(),
  artist: artist('artist').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  country: text('country'),
  region: text('region'),
  device: text('device'),
  referral: text('referral'),
}, table => [index('votes_created_at').on(table.createdAt)])

export const tally = pgTable('tally', {
  artist: artist('artist').primaryKey(),
  count: counter('count'),
})

export const geography = pgTable('geography', {
  location: text('location').primaryKey(),
  tupac: counter('tupac'),
  biggie: counter('biggie'),
})

export const history = pgTable('history', {
  hour: bigint('hour', { mode: 'number' }).primaryKey(),
  firstVote: bigint('first_vote', { mode: 'number' }).notNull(),
  tupac: counter('tupac'),
  biggie: counter('biggie'),
})

export const voteLimits = pgTable('vote_limits', {
  key: text('key').primaryKey(),
  window: timestamp('window', { withTimezone: true }).notNull(),
  attempts: counter('attempts'),
}, table => [index('vote_limits_window').on(table.window)])

export const engagement = pgTable('engagement', {
  minute: timestamp('minute', { withTimezone: true }).notNull(),
  event: text('event').notNull(),
  hits: counter('hits'),
}, table => [primaryKey({ columns: [table.minute, table.event] })])
