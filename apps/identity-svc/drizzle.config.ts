import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './apps/identity-svc/src/database/schema/index.ts',
  out: './apps/identity-svc/drizzle',
  dbCredentials: {
    url: process.env.IDENTITY_DATABASE_URL ?? '',
  }
});
