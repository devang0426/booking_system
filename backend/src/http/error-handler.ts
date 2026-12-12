import { DrizzleQueryError } from 'drizzle-orm';
import type { ErrorRequestHandler } from 'express';

import { AppError } from '../shared/errors.js';

// express.json() reports a body it can't parse with this type.
function isJsonParseError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  );
}

function toAppError(error: unknown): AppError | undefined {
  if (error instanceof AppError) {
    return error;
  }
  if (isJsonParseError(error)) {
    return new AppError(400, 'VALIDATION_FAILED', 'The request body is not valid JSON.');
  }

  return undefined;
}

type DriverError = Error & { code?: string; table?: string; column?: string; constraint?: string };

// A failed query carries its params, and Postgres puts the failing row in `detail`.
// Either can hold a password hash, so log only what names the problem.
function toLoggable(error: unknown): unknown {
  if (!(error instanceof DrizzleQueryError)) {
    return error;
  }

  const cause = error.cause as DriverError | undefined;
  return {
    name: error.name,
    query: error.query,
    cause: cause && {
      message: cause.message,
      code: cause.code,
      table: cause.table,
      column: cause.column,
      constraint: cause.constraint,
    },
  };
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const appError = toAppError(error);
  if (appError) {
    res.status(appError.status).json({
      error: { code: appError.code, message: appError.message, details: appError.details },
    });
    return;
  }

  // Log the error only, never the request: its body may hold a password.
  console.error(toLoggable(error));
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  });
};
