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

export class EmailTakenError extends AppError {
  constructor() {
    super(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    // One message for a wrong email and a wrong password, so it never reveals who is registered.
    super(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
}

export class UnauthenticatedError extends AppError {
  constructor() {
    super(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  }
}

export class ForbiddenError extends AppError {
  constructor() {
    super(403, 'FORBIDDEN', "You don't have permission to do that.");
  }
}

export class NotFoundError extends AppError {
  constructor() {
    super(404, 'NOT_FOUND', 'The requested resource was not found.');
  }
}

export class EventCodeTakenError extends AppError {
  constructor() {
    super(409, 'EVENT_CODE_TAKEN', 'Another event already uses this code.');
  }
}

function seatsLeftMessage(seatsLeft: number): string {
  if (seatsLeft === 0) {
    return 'This event is sold out.';
  }
  const seats = seatsLeft === 1 ? 'seat' : 'seats';

  return `Only ${seatsLeft} ${seats} left. Choose ${seatsLeft} or fewer.`;
}

export class NotEnoughSeatsError extends AppError {
  constructor(seatsLeft: number) {
    super(409, 'NOT_ENOUGH_SEATS', seatsLeftMessage(seatsLeft));
  }
}

export class EventStartedError extends AppError {
  constructor() {
    super(409, 'EVENT_STARTED', 'This event has already started.');
  }
}

export class BookingAlreadyCancelledError extends AppError {
  constructor() {
    super(409, 'BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled.');
  }
}

export class EventHasBookingsError extends AppError {
  constructor() {
    super(409, 'EVENT_HAS_BOOKINGS', "This event has confirmed bookings, so it can't be deleted.");
  }
}

export class DemoLoginDisabledError extends AppError {
  constructor() {
    super(403, 'DEMO_LOGIN_DISABLED', 'Demo sign-in is disabled.');
  }
}

export class DemoAccountNotFoundError extends AppError {
  constructor() {
    super(404, 'DEMO_ACCOUNT_NOT_FOUND', 'Demo account is not seeded yet. Run npm run db:seed.');
  }
}
