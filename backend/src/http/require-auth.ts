import type { RequestHandler } from 'express';

import type { TokenService } from '../modules/auth/token.service.js';
import { UnauthenticatedError } from '../shared/errors.js';
import './types.js';

const BEARER_PREFIX = 'Bearer ';

/** Lets the request through only with a valid Bearer token, and sets req.user from it. */
export function requireAuth(tokens: TokenService): RequestHandler {
  return async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith(BEARER_PREFIX)) {
      throw new UnauthenticatedError();
    }

    req.user = await tokens.verify(header.slice(BEARER_PREFIX.length));
    next();
  };
}
