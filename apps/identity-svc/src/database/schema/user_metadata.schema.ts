import {
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { users } from './users.schema';

export const userMetadata = pgTable('user_metadata', {
  id: text('id')
    .primaryKey()
    .default(sql`UPPER(REPLACE(uuid_generate_v4()::TEXT, '-', ''))`),

  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  verificationToken: text('verification_token'),
  verificationTokenExp: timestamp('verification_token_exp'),

  forgotPasswordToken: text('forgot_password_token'),
  forgotPasswordTokenExp: timestamp('forgot_password_token_exp'),

  refreshToken: text('refresh_token'),

  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 100 }).default('SYSTEM'),

  modifiedAt: timestamp('modified_at').defaultNow(),
  modifiedBy: varchar('modified_by', { length: 100 }).default('SYSTEM'),

  version: integer('version').default(1),
  isDeleted: boolean('is_deleted').default(false),
});
