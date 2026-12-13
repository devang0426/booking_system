// Loads .env.local (then .env) before db/client.ts reads DATABASE_URL_POOLED.
import '../src/config/load-local-env.js';

import { closeDb, db } from '../src/db/client.js';
import { DEMO_USER_EMAIL, parseSeedEnv, seed } from '../src/seed/seed.js';

const env = parseSeedEnv(process.env);

try {
  const summary = await seed(db, env, new Date());

  console.info(`Admin:     ${env.SEED_ADMIN_EMAIL.toLowerCase()} (password: SEED_ADMIN_PASSWORD)`);
  console.info(`Demo user: ${DEMO_USER_EMAIL} (password: SEED_USER_PASSWORD)`);
  console.info(`Accounts with these emails: ${summary.accounts} (expected 2)`);
  console.info(
    `Events with the seed codes: ${summary.events} (expected ${summary.expectedEvents})`,
  );
} finally {
  await closeDb();
}
