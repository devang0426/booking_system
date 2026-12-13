import { rupeesToPaise } from '../../lib/money';
import type { EventFormField, EventFormValues } from './eventFormValues';

export type EventFormErrors = Partial<Record<EventFormField, string>>;

export type EventFormMode = 'create' | 'edit';

// The server's rules, checked first in the browser so most mistakes never leave it.
const CODE_PATTERN = /^[A-Za-z0-9-]{3,20}$/;
const WHOLE_NUMBER = /^\d+$/;

function priceError(text: string): string | undefined {
  if (!text.trim()) {
    return 'Enter a price.';
  }
  if (text.trim().startsWith('-')) {
    return "The price can't be negative.";
  }
  if (rupeesToPaise(text) === null) {
    return 'Enter an amount, like 499 or 499.50.';
  }
  return undefined;
}

function startsAtError(text: string, now: Date): string | undefined {
  if (!text) {
    return 'Choose a date and time.';
  }
  const startsAt = new Date(text);
  if (Number.isNaN(startsAt.getTime())) {
    return 'Choose a date and time.';
  }
  if (startsAt <= now) {
    return 'The event must start in the future.';
  }
  return undefined;
}

function seatsError(text: string): string | undefined {
  if (!text.trim()) {
    return 'Enter the number of seats.';
  }
  if (!WHOLE_NUMBER.test(text.trim())) {
    return 'Enter a whole number of seats, 0 or more.';
  }
  return undefined;
}

/** Field errors for the event form. Empty means it can be sent. Seats are checked on create only. */
export function validateEventForm(
  values: EventFormValues,
  mode: EventFormMode,
  now: Date,
): EventFormErrors {
  const code = values.code.trim();
  const errors: EventFormErrors = {
    code: !code
      ? 'Enter an event code.'
      : CODE_PATTERN.test(code)
        ? undefined
        : 'Use 3 to 20 letters, digits or dashes.',
    name: values.name.trim() ? undefined : 'Enter a name.',
    venue: values.venue.trim() ? undefined : 'Enter a venue.',
    category: values.category ? undefined : 'Choose a category.',
    startsAt: startsAtError(values.startsAt, now),
    ticketPrice: priceError(values.ticketPrice),
    seatsAvailable: mode === 'create' ? seatsError(values.seatsAvailable) : undefined,
  };

  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as EventFormErrors;
}
