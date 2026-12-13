import type { Event } from '../api/types';

let nextId = 1;

/** An upcoming event with 42 seats at ₹500, with any field overridden. */
export function makeEvent(overrides: Partial<Event> = {}): Event {
  const id = `event-${nextId++}`;

  return {
    id,
    code: `EVT-${id}`,
    name: 'Jazz Night',
    venue: 'Blue Frog, Mumbai',
    category: 'concert',
    startsAt: '2026-12-31T19:30:00Z',
    ticketPrice: 50000,
    seatsAvailable: 42,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}
