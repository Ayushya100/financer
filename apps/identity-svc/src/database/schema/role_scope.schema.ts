import {
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { userRole } from './user_role.schema';
import { userScope } from './user_scope.schema';

export const roleScope = pgTable('role_scope', {
  id: text('id')
    .primaryKey()
    .default(sql`UPPER(REPLACE(uuid_generate_v4()::TEXT, '-', ''))`),

  roleId: text('role_id')
    .notNull()
    .references(() => userRole.id, { onDelete: 'cascade' }),
  scopeId: text('scope_id')
    .notNull()
    .references(() => userScope.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 100 }).default('SYSTEM'),

  modifiedAt: timestamp('modified_at').defaultNow(),
  modifiedBy: varchar('modified_by', { length: 100 }).default('SYSTEM'),

  version: integer('version').default(1),
  isDeleted: boolean('is_deleted').default(false),
});
