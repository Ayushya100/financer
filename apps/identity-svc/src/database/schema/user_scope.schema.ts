import {
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const userScope = pgTable('user_scope', {
  id: text('id')
    .primaryKey()
    .default(sql`UPPER(REPLACE(uuid_generate_v4()::TEXT, '-', ''))`),

  scopeCd: varchar('scope_cd', { length: 255 }).notNull().unique(),
  scopeDesc: text('scope_desc').notNull(),

  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 100 }).default('SYSTEM'),

  modifiedAt: timestamp('modified_at').defaultNow(),
  modifiedBy: varchar('modified_by', { length: 100 }).default('SYSTEM'),

  version: integer('version').default(1),
  isDeleted: boolean('is_deleted').default(false),
});
