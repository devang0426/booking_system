import type { Event } from '../../db/schema.js';
import { EventStartedError, NotEnoughSeatsError } from '../../shared/errors.js';

/** A booking needs an event that has not started, with enough seats left. */
export function assertCanBook(event: Event, tickets: number, now: Date): void {
  if (event.startsAt <= now) {
    throw new EventStartedError();
  }
  if (tickets > event.seatsAvailable) {
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}
