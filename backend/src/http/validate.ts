import type { RequestHandler } from 'express';
import type { z } from 'zod';

import { type ErrorDetail, ValidationError } from '../shared/errors.js';

export type RequestSchemas = {
  body?: z.ZodType;
};

function toDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
}

/** Parses the request with zod and replaces it with the parsed (normalised) values. */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    if (schemas.body) {
      const result = schemas.body.safeParse(req.body ?? {});
      if (!result.success) {
        throw new ValidationError(toDetails(result.error));
      }
      req.body = result.data;
    }

    next();
  };
}
