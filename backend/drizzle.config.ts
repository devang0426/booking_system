import { defineConfig } from 'drizzle-kit';

import { loadFirstEnvFile } from './src/config/load-env-file.js';

loadFirstEnvFile(['.env.local', '.env']);

// Migrations use the direct connection. The app uses the pooled one.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL (the direct Neon connection) is not set.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
  strict: true,
});
