import type { Event } from '../api/types';

export type EventStatus = 'available' | 'few-left' | 'sold-out' | 'started';

/** At or below this many seats, a card warns that few are left. */
export const FEW_SEATS_LEFT = 10;

/** What a card shows about an event. Started wins, because it can't be booked at all. */
export function getEventStatus(
  event: Pick<Event, 'startsAt' | 'seatsAvailable'>,
  now: Date,
): EventStatus {
  if (new Date(event.startsAt) <= now) {
    return 'started';
  }
  if (event.seatsAvailable === 0) {
    return 'sold-out';
  }
  if (event.seatsAvailable <= FEW_SEATS_LEFT) {
    return 'few-left';
  }

  return 'available';
}
