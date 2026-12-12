import type { Request } from 'express';

import type { AuthUser } from '../modules/auth/auth.types.js';

// Augments the core Request, which every route handler's req uses,
// so req.user is typed after requireAuth has run.
declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** A request whose body validate() has already parsed. */
export type BodyRequest<Body> = Request<Record<string, string>, unknown, Body>;

/** A request with a validated :id param. */
export type IdRequest = Request<{ id: string }>;

/** A request with a validated :id param and a parsed body. */
export type IdBodyRequest<Body> = Request<{ id: string }, unknown, Body>;
