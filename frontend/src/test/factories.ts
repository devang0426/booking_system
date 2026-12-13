import type { Event, MyBooking } from '../api/types';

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

/** A confirmed booking of 2 tickets for an upcoming event, with any field overridden. */
export function makeMyBooking(overrides: Partial<MyBooking> = {}): MyBooking {
  const id = `booking-${nextId++}`;

  return {
    id,
    userId: 'user-1',
    eventId: 'event-1',
    tickets: 2,
    totalPrice: 100000,
    status: 'confirmed',
    bookedAt: '2026-12-13T10:00:00Z',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 'event-1',
      code: 'JAZZ-01',
      name: 'Jazz Night',
      venue: 'Blue Frog, Mumbai',
      startsAt: '2026-12-31T19:30:00Z',
    },
    ...overrides,
  };
}
