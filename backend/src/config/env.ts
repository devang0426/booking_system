import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL_POOLED: z.url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CORS_ORIGIN: z.url().optional(),
  PORT: z.coerce.number().int().positive().default(4000),
  SEED_ADMIN_EMAIL: z.email().optional(),
  DEMO_LOGIN_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
});

export type Env = z.infer<typeof envSchema>;

// A key copied from .env.example with no value means "not set", so defaults apply.
function dropEmptyValues(source: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
}

/** Validates env vars at startup, so a missing key fails loudly by name. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(dropEmptyValues(source));

  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables:\n  ${problems.join('\n  ')}`);
  }

  return result.data;
}
