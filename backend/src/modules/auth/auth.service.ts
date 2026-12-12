import { EmailTakenError, InvalidCredentialsError } from '../../shared/errors.js';
import { hashPassword, verifyPassword } from './password.js';
import type { PublicUser } from './auth.types.js';
import type { TokenService } from './token.service.js';
import type { UsersRepository } from './users.repository.js';

export type RegisterInput = { name: string; email: string; password: string };
export type LoginInput = { email: string; password: string };
export type AuthResult = { user: PublicUser; token: string };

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

  async login(input: LoginInput): Promise<AuthResult> {
    const found = await this.users.findByEmail(input.email);
    if (!(await verifyPassword(input.password, found!.passwordHash))) {
      throw new InvalidCredentialsError();
    }
    const user: PublicUser = { id: found!.id, name: found!.name, email: found!.email, role: found!.role };
    const token = await this.tokens.sign({ id: user.id, role: user.role });

    return { user, token };
  }
}
