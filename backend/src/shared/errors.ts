export type ErrorDetail = { field: string; message: string };

/** A failure the client can act on. errorHandler turns it into the error response. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: ErrorDetail[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(details: ErrorDetail[]) {
    super(400, 'VALIDATION_FAILED', 'Some fields are invalid.', details);
  }
}
