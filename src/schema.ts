import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const votes = sqliteTable('votes', {
  id: text('id').primaryKey(),
  voterId: text('voter_id').notNull().unique(),
  artist: text('artist', { enum: ['tupac', 'biggie'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  country: text("country"),
  region: text("region"),
  device: text("device"),
  referral: text("referral"),
}, table => [index('votes_created_at').on(table.createdAt)])

export const tally = sqliteTable('tally', {
  artist: text('artist').primaryKey(),
  count: integer('count').notNull().default(0),
})

export const geography = sqliteTable('geography', {
  location: text('location').primaryKey(),
  tupac: integer('tupac').notNull(),
  biggie: integer('biggie').notNull(),
})

export const history = sqliteTable('history', {
  hour: integer('hour').primaryKey(),
  firstVote: integer('first_vote').notNull(),
  tupac: integer('tupac').notNull(),
  biggie: integer('biggie').notNull(),
})
