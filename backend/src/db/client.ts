import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';

import { parseEnv } from '../config/env.js';
import * as schema from './schema.js';

// A Pool, not neon-http, because booking and cancelling need transactions.
// Node 22 has a global WebSocket, so neonConfig.webSocketConstructor isn't set.
const pool = new Pool({ connectionString: parseEnv(process.env).DATABASE_URL_POOLED });

export const db = drizzle({ client: pool, schema });

export type Db = typeof db;

/** Closes the pool's connections, so a script can exit. The server never calls it. */
export function closeDb(): Promise<void> {
  return pool.end();
}
