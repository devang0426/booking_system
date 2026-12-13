import { inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

import type { Db } from '../db/client.js';
import { events, type NewUser, users } from '../db/schema.js';
import { DEFAULT_PASSWORD_COST, hashPassword } from '../modules/auth/password.js';
import { buildSeedEvents } from './seed-events.js';

export const DEMO_USER_EMAIL = 'user@admitone.dev';

// The same password rule as register, so the seeded accounts can log in through the app.
const seedEnvSchema = z.object({
  SEED_ADMIN_EMAIL: z.email(),
  SEED_ADMIN_PASSWORD: z.string().min(8),
  SEED_USER_PASSWORD: z.string().min(8),
});

export type SeedEnv = z.infer<typeof seedEnvSchema>;

/** Reads the seed accounts from env. Errors name the key, never its value. */
export function parseSeedEnv(source: Record<string, string | undefined>): SeedEnv {
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = seedEnvSchema.safeParse(present);

  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error(`Set these in backend/.env.local before seeding: ${keys.join(', ')}`);
  }
  // Both accounts are upserted by email: with the same email the demo user would overwrite the admin.
  if (result.data.SEED_ADMIN_EMAIL.trim().toLowerCase() === DEMO_USER_EMAIL) {
    throw new Error(
      `SEED_ADMIN_EMAIL must not be ${DEMO_USER_EMAIL}: that is the demo user. Use another address.`,
    );
  }
  return result.data;
}

export type SeedSummary = {
  /** Rows found afterwards with the seeded emails: 2 means no duplicates. */
  accounts: number;
  /** Rows found afterwards with the seeded codes: one per seed event means no duplicates. */
  events: number;
  expectedEvents: number;
};

type SeedAccount = Pick<NewUser, 'name' | 'email' | 'role'> & { password: string };

/** Creates the account, or brings an existing one with this email up to date. */
async function upsertAccount(db: Db, account: SeedAccount): Promise<void> {
  const passwordHash = await hashPassword(account.password, DEFAULT_PASSWORD_COST);
  const email = account.email.trim().toLowerCase();

  await db
    .insert(users)
    .values({ name: account.name, email, passwordHash, role: account.role })
    .onConflictDoUpdate({
      target: users.email,
      set: { name: account.name, passwordHash, role: account.role },
    });
}

/**
 * Upserts the demo admin, the demo user and the demo events. Safe to run again: rows are
 * matched by email and by code. A re-run refreshes event details and start times, but never
 * seats, because bookings may already have used some.
 */
export async function seed(db: Db, env: SeedEnv, now: Date): Promise<SeedSummary> {
  const accounts: SeedAccount[] = [
    {
      name: 'Admit One Admin',
      email: env.SEED_ADMIN_EMAIL,
      role: 'admin',
      password: env.SEED_ADMIN_PASSWORD,
    },
    { name: 'Demo User', email: DEMO_USER_EMAIL, role: 'user', password: env.SEED_USER_PASSWORD },
  ];
  for (const account of accounts) {
    await upsertAccount(db, account);
  }

  const seedEvents = buildSeedEvents(now);
  await db
    .insert(events)
    .values(seedEvents)
    .onConflictDoUpdate({
      target: events.code,
      set: {
        name: sql`excluded.name`,
        venue: sql`excluded.venue`,
        category: sql`excluded.category`,
        startsAt: sql`excluded.starts_at`,
        ticketPrice: sql`excluded.ticket_price`,
        updatedAt: now,
      },
    });

  const [accountCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(
      inArray(
        users.email,
        accounts.map((account) => account.email.trim().toLowerCase()),
      ),
    );
  const [eventCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(events)
    .where(
      inArray(
        events.code,
        seedEvents.map((event) => event.code),
      ),
    );

  return {
    accounts: accountCount.count,
    events: eventCount.count,
    expectedEvents: seedEvents.length,
  };
}
