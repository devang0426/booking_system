import type { AuthUser, PublicUser, Role } from '../../src/modules/auth/auth.types.js';
import { insertUser } from './factory.js';
import { testTokens } from './tokens.js';

export type TestAccount = { user: PublicUser; token: string };

async function createTestAccount(role: Role): Promise<TestAccount> {
  const { id, name, email } = await insertUser({ role });
  const authUser: AuthUser = { id, role };

  return { user: { id, name, email, role }, token: await testTokens.sign(authUser) };
}

/** A user row (recorded for cleanup) and a token that createTestApp() accepts. */
export function createTestUser(): Promise<TestAccount> {
  return createTestAccount('user');
}

/** An admin row (recorded for cleanup) and a token that createTestApp() accepts. */
export function createTestAdmin(): Promise<TestAccount> {
  return createTestAccount('admin');
}
