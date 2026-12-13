import type { EventInput } from '../../api/admin';
import type { Category, Event } from '../../api/types';
import { paiseToRupees, rupeesToPaise } from '../../lib/money';

/**
 * The form's fields, as typed. They use the API's names, so the server's field errors
 * (`details[].field`) land under the matching field.
 */
export type EventFormValues = {
  code: string;
  name: string;
  venue: string;
  category: Category | '';
  /** A `datetime-local` value, e.g. "2026-12-20T19:30", in the admin's time zone. */
  startsAt: string;
  /** Rupees, e.g. "1499.50". */
  ticketPrice: string;
  /** Create only. */
  seatsAvailable: string;
};

export type EventFormField = keyof EventFormValues;

export const EVENT_FORM_FIELDS: EventFormField[] = [
  'code',
  'name',
  'venue',
  'category',
  'startsAt',
  'ticketPrice',
  'seatsAvailable',
];

export const emptyEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** An ISO time as a `datetime-local` value in the browser's time zone. */
function toLocalDateTime(iso: string): string {
  const date = new Date(iso);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Turns checked form values into what the API takes. A `datetime-local` value has no
 * offset, so `new Date` reads it as local time.
 */
export function toEventInput(values: EventFormValues): EventInput {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category as Category,
    startsAt: new Date(values.startsAt).toISOString(),
    ticketPrice: rupeesToPaise(values.ticketPrice) ?? 0,
  };
}

/** Prefills the edit form. Seats stay empty: they change only through Add seats. */
export function toFormValues(event: Event): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalDateTime(event.startsAt),
    ticketPrice: paiseToRupees(event.ticketPrice),
    seatsAvailable: '',
  };
}
