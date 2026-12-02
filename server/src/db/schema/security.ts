import { index, integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core'

export const rateLimitBuckets = pgTable(
  'rate_limit_buckets',
  {
    key: varchar('key', { length: 180 }).primaryKey(),
    hits: integer('hits').notNull().default(1),
    windowEndsAt: timestamp('window_ends_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('rate_limit_buckets_window_ends_idx').on(table.windowEndsAt)],
)
