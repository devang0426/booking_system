import type { AuthUser } from '../modules/auth/auth.types.js';

// Augments the core Request, which every route handler's req uses,
// so req.user is typed after requireAuth has run.
declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}
