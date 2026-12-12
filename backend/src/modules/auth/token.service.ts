import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';

import type { Clock } from '../../shared/clock.js';
import { UnauthenticatedError } from '../../shared/errors.js';
import type { AuthUser } from './auth.types.js';

const ALGORITHM = 'HS256';
const SECONDS_PER_UNIT = { s: 1, m: 60, h: 3600, d: 86400 } as const;

// jose reads string expiries against the real clock, so convert here and use ours.
function durationToSeconds(duration: string): number {
  const match = /^(\d+)\s*([smhd])$/.exec(duration.trim());
  if (!match) {
    throw new Error(`Invalid token lifetime "${duration}". Use a number and s, m, h or d.`);
  }

  return Number(match[1]) * SECONDS_PER_UNIT[match[2] as keyof typeof SECONDS_PER_UNIT];
}

const payloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(['user', 'admin']),
});

function toEpochSeconds(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

export type TokenServiceOptions = {
  secret: string;
  expiresIn: string;
  clock: Clock;
};

/** The only place that knows about JWTs. */
export class TokenService {
  private readonly secret: Uint8Array;
  private readonly lifetimeSeconds: number;
  private readonly clock: Clock;

  constructor(options: TokenServiceOptions) {
    this.secret = new TextEncoder().encode(options.secret);
    this.lifetimeSeconds = durationToSeconds(options.expiresIn);
    this.clock = options.clock;
  }

  /** Signs { sub: id, role }, valid for the configured lifetime from now. */
  async sign(user: AuthUser): Promise<string> {
    const issuedAt = toEpochSeconds(this.clock());

    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(user.id)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + this.lifetimeSeconds)
      .sign(this.secret);
  }

  /** Returns who the token belongs to. Any bad, tampered or expired token is UNAUTHENTICATED. */
  async verify(token: string): Promise<AuthUser> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: [ALGORITHM],
        currentDate: this.clock(),
      });
      const claims = payloadSchema.parse(payload);

      return { id: claims.sub, role: claims.role };
    } catch {
      throw new UnauthenticatedError();
    }
  }
}
