import type { RequestHandler } from 'express';

import { ForbiddenError } from '../shared/errors.js';
import './types.js';

/** Runs after requireAuth. Lets only admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    next(new ForbiddenError());
    return;
  }

  next();
};
