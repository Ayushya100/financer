import {
  pgEnum,
  pgTable,
  text,
  varchar,
  date,
  timestamp,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { userRole } from './user_role.schema';

// Enums
export const genderEnum = pgEnum('gender_opt', ['M', 'F', 'O']);

export const loginTypeEnum = pgEnum('login_type_opt', [
  'EMAIL_PASSWORD',
  'GOOGLE',
]);

// Users Table
export const users = pgTable('users', {
  id: text('id')
    .primaryKey()
    .default(sql`UPPER(REPLACE(uuid_generate_v4()::TEXT, '-', ''))`),

  roleId: text('role_id')
    .notNull()
    .references(() => userRole.id),

  firstName: text('first_name').notNull(),
  lastName: text('last_name'),

  username: text('username').notNull().unique(),
  emailId: text('email_id').notNull().unique(),

  password: text('password').notNull(),

  gender: genderEnum('gender'),
  dob: date('dob'),

  contactNumber: varchar('contact_number', { length: 15 }),
  profileImgUri: text('profile_img_uri'),

  isVerified: boolean('is_verified').default(false),

  lastLogin: timestamp('last_login'),

  loginType: loginTypeEnum('login_type'),

  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 100 }).default('SYSTEM'),

  modifiedAt: timestamp('modified_at').defaultNow(),
  modifiedBy: varchar('modified_by', { length: 100 }).default('SYSTEM'),

  version: integer('version').default(1),
  isDeleted: boolean('is_deleted').default(false),
});
