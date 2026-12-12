import type { User } from '../../db/schema.js';
import { EmailTakenError, InvalidCredentialsError } from '../../shared/errors.js';
import type { PublicUser } from './auth.types.js';
import { hashPassword, verifyPassword } from './password.js';
import type { TokenService } from './token.service.js';
import type { UsersRepository } from './users.repository.js';

export type RegisterInput = { name: string; email: string; password: string };
export type LoginInput = { email: string; password: string };
export type AuthResult = { user: PublicUser; token: string };

// Drops the password hash, so it can't reach a response.
function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: TokenService,
    private readonly passwordCost: number,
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
}
