import type { RequestHandler } from 'express';

import { NotFoundError } from '../shared/errors.js';

/** Runs after every route, so anything unmatched becomes a 404 in the standard shape. */
export const notFound: RequestHandler = () => {
  throw new NotFoundError();
};
