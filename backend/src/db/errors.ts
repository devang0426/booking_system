import { DrizzleQueryError } from 'drizzle-orm';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

function isViolation(error: unknown, code: string, constraint: string): boolean {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as { code?: string; constraint?: string } | undefined;
  return cause?.code === code && cause.constraint === constraint;
}

/** True when a query failed because it broke the named unique constraint. */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return isViolation(error, UNIQUE_VIOLATION, constraint);
}

/** True when a query failed because a row in another table still points at it. */
export function isForeignKeyViolation(error: unknown, constraint: string): boolean {
  return isViolation(error, FOREIGN_KEY_VIOLATION, constraint);
}
