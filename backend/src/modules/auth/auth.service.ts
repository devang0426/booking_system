import type { User } from '../../db/schema.js';
import {
  DemoAccountNotFoundError,
  DemoLoginDisabledError,
  EmailTakenError,
  InvalidCredentialsError,
} from '../../shared/errors.js';
import type { PublicUser, Role } from './auth.types.js';
import { hashPassword, verifyPassword } from './password.js';
import type { TokenService } from './token.service.js';
import type { UsersRepository } from './users.repository.js';

export type RegisterInput = { name: string; email: string; password: string };
export type LoginInput = { email: string; password: string };
export type AuthResult = { user: PublicUser; token: string };
export type DemoLoginConfig = {
  enabled: boolean;
  adminEmail?: string;
  userEmail?: string;
};

const DEFAULT_DEMO_ADMIN_EMAIL = 'admin@admitone.dev';
const DEFAULT_DEMO_USER_EMAIL = 'user@admitone.dev';

// Drops the password hash, so it can't reach a response.
function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: TokenService,
    private readonly passwordCost: number,
    private readonly demo: DemoLoginConfig = { enabled: true },
  ) {}

  /** Creates an account with the role "user". An email can be registered only once. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await hashPassword(input.password, this.passwordCost);
    const user = await this.users.create({ name: input.name, email: input.email, passwordHash });
    if (!user) {
      throw new EmailTakenError();
    }

    const token = await this.tokens.sign({ id: user.id, role: user.role });

    return { user, token };
  }

  /** Logs in with email and password. A wrong email and a wrong password fail the same way. */
  async login(input: LoginInput): Promise<AuthResult> {
    const found = await this.users.findByEmail(input.email);
    if (!found || !(await verifyPassword(input.password, found.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    const user = toPublicUser(found);
    const token = await this.tokens.sign({ id: user.id, role: user.role });

    return { user, token };
  }

  /** One-click reviewer sign-in for the seeded demo admin or demo user account. */
  async demoLogin(role: Role): Promise<AuthResult> {
    if (!this.demo.enabled) {
      throw new DemoLoginDisabledError();
    }

    const user = await this.resolveDemoUser(role);
    if (!user || user.role !== role) {
      throw new DemoAccountNotFoundError();
    }

    const token = await this.tokens.sign({ id: user.id, role: user.role });

    return { user, token };
  }

  private async resolveDemoUser(role: Role): Promise<PublicUser | undefined> {
    const demoUserEmail = (this.demo.userEmail ?? DEFAULT_DEMO_USER_EMAIL).trim().toLowerCase();
    if (role === 'user') {
      return this.users.findPublicByEmail(demoUserEmail);
    }

    const configuredAdmin = this.demo.adminEmail?.trim().toLowerCase();
    if (configuredAdmin && configuredAdmin !== demoUserEmail) {
      return this.users.findPublicByEmail(configuredAdmin);
    }

    return (
      (await this.users.findPublicByEmail(DEFAULT_DEMO_ADMIN_EMAIL)) ??
      this.users.findFirstByRole('admin')
    );
  }
}
