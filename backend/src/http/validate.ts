import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';

import { type ErrorDetail, ValidationError } from '../shared/errors.js';

export type RequestSchemas = {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
};

function toDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
}

/** Parses the request with zod and replaces it with the parsed (normalised) values. */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    const details: ErrorDetail[] = [];
    const parsed: Partial<Record<keyof RequestSchemas, unknown>> = {};

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        parsed[part] = result.data;
      } else {
        details.push(...toDetails(result.error));
      }
    }

    if (details.length > 0) {
      throw new ValidationError(details);
    }

    for (const part of Object.keys(parsed) as (keyof RequestSchemas)[]) {
      replacePart(req, part, parsed[part]);
    }

    next();
  };
}

// Express 5 makes req.query a getter, so define the parsed value on the request itself.
function replacePart(req: Request, part: keyof RequestSchemas, value: unknown): void {
  Object.defineProperty(req, part, { value, writable: true, configurable: true, enumerable: true });
}
