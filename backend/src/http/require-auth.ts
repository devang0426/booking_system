import type { RequestHandler } from 'express';

import type { TokenService } from '../modules/auth/token.service.js';
import { UnauthenticatedError } from '../shared/errors.js';

const BEARER_PREFIX = 'Bearer ';

export function requireAuth(_tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith(BEARER_PREFIX)) {
      throw new UnauthenticatedError();
    }

    next();
  };
}
