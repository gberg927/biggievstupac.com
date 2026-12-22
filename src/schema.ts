import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const votes = sqliteTable('votes', {
  id: text('id').primaryKey(),
  voterId: text('voter_id').notNull().unique(),
  artist: text('artist', { enum: ['tupac', 'biggie'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  country: text("country"),
  region: text("region"),
  device: text("device"),
  referral: text("referral"),
})
