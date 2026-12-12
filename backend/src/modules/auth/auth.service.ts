import { hashPassword } from './password.js';
import type { PublicUser } from './auth.types.js';
import type { TokenService } from './token.service.js';
import type { UsersRepository } from './users.repository.js';

export type RegisterInput = { name: string; email: string; password: string };
export type AuthResult = { user: PublicUser; token: string };

export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: TokenService,
    private readonly passwordCost: number,
  ) {}

  /** Creates an account. Everyone who registers gets the role "user". */
  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await hashPassword(input.password, this.passwordCost);
    const user = await this.users.create({ name: input.name, email: input.email, passwordHash });
    const token = await this.tokens.sign({ id: user.id, role: user.role });

    return { user, token };
  }
}
