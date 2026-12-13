import type { Event } from '../../db/schema.js';
import { NotEnoughSeatsError } from '../../shared/errors.js';

/** Throws when this booking may not go ahead: there must be enough seats left. */
export function assertCanBook(event: Event, tickets: number, _now: Date): void {
  if (tickets > event.seatsAvailable) {
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}
