import { describe, expect, it } from 'vitest';

import type { Booking, Event } from '../../db/schema.js';
import {
  BookingAlreadyCancelledError,
  EventStartedError,
  ForbiddenError,
  NotEnoughSeatsError,
} from '../../shared/errors.js';
import { assertCanBook, assertCanCancel, bookingTotal, canCancel } from './booking.rules.js';

const NOW = new Date('2026-12-01T00:00:00.000Z');

function eventWith(changes: Partial<Event> = {}): Event {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    code: 'JAZZ-01',
    name: 'Jazz Night',
    venue: 'Blue Frog, Mumbai',
    category: 'concert',
    startsAt: new Date('2027-03-01T19:30:00.000Z'),
    ticketPrice: 150000,
    seatsAvailable: 3,
    createdAt: NOW,
    updatedAt: NOW,
    ...changes,
  };
}

const OWNER_ID = '00000000-0000-4000-8000-0000000000aa';

function bookingWith(changes: Partial<Booking> = {}): Booking {
  return {
    id: '00000000-0000-4000-8000-0000000000b1',
    userId: OWNER_ID,
    eventId: eventWith().id,
    tickets: 2,
    totalPrice: 300000,
    status: 'confirmed',
    bookedAt: NOW,
    cancelledAt: null,
    ...changes,
  };
}

describe('assertCanBook', () => {
  it('allows booking fewer tickets than the seats available', () => {
    const event = eventWith({ seatsAvailable: 3 });

    const book = () => assertCanBook(event, 2, NOW);

    expect(book).not.toThrow();
  });

  it('allows booking exactly the seats available', () => {
    const event = eventWith({ seatsAvailable: 3 });

    const book = () => assertCanBook(event, 3, NOW);

    expect(book).not.toThrow();
  });

  it('throws NotEnoughSeatsError, naming the seats left, for one more than available', () => {
    const event = eventWith({ seatsAvailable: 3 });

    const book = () => assertCanBook(event, 4, NOW);

    expect(book).toThrow(NotEnoughSeatsError);
    expect(book).toThrow('Only 3 seats left. Choose 3 or fewer.');
  });

  it.each([
    [1, 'Only 1 seat left. Choose 1 or fewer.'],
    [0, 'This event is sold out.'],
  ])('words the NotEnoughSeatsError message for %i seats left', (seatsAvailable, message) => {
    const event = eventWith({ seatsAvailable });

    const book = () => assertCanBook(event, seatsAvailable + 1, NOW);

    expect(book).toThrow(message);
  });

  it.each([
    ['at now', '2026-12-01T00:00:00.000Z'],
    ['before now', '2026-11-30T23:59:59.000Z'],
  ])('throws EventStartedError for an event that starts %s', (_case, startsAt) => {
    const event = eventWith({ startsAt: new Date(startsAt) });

    const book = () => assertCanBook(event, 1, NOW);

    expect(book).toThrow(EventStartedError);
  });
});

describe('bookingTotal', () => {
  it('multiplies the ticket price in paise by the tickets', () => {
    const event = eventWith({ ticketPrice: 150000 });

    const total = bookingTotal(event, 3);

    expect(total).toBe(450000);
  });
});

describe('assertCanCancel', () => {
  it('lets the owner cancel a confirmed booking before the event starts', () => {
    const booking = bookingWith({ status: 'confirmed' });

    const cancel = () => assertCanCancel(booking, eventWith(), OWNER_ID, NOW);

    expect(cancel).not.toThrow();
  });

  it('throws ForbiddenError for someone who does not own the booking', () => {
    const booking = bookingWith({ userId: OWNER_ID });

    const cancel = () =>
      assertCanCancel(booking, eventWith(), '00000000-0000-4000-8000-0000000000cc', NOW);

    expect(cancel).toThrow(ForbiddenError);
  });

  it('throws BookingAlreadyCancelledError for a cancelled booking', () => {
    const booking = bookingWith({ status: 'cancelled', cancelledAt: NOW });

    const cancel = () => assertCanCancel(booking, eventWith(), OWNER_ID, NOW);

    expect(cancel).toThrow(BookingAlreadyCancelledError);
  });

  it.each([
    ['at now', '2026-12-01T00:00:00.000Z'],
    ['before now', '2026-11-30T23:59:59.000Z'],
  ])('throws EventStartedError when the event starts %s', (_case, startsAt) => {
    const event = eventWith({ startsAt: new Date(startsAt) });

    const cancel = () => assertCanCancel(bookingWith(), event, OWNER_ID, NOW);

    expect(cancel).toThrow(EventStartedError);
  });
});

describe('canCancel', () => {
  const FUTURE = '2027-03-01T19:30:00.000Z';
  const STARTED = '2026-12-01T00:00:00.000Z';

  it.each([
    ['confirmed', FUTURE, true],
    ['confirmed', STARTED, false],
    ['cancelled', FUTURE, false],
    ['cancelled', STARTED, false],
  ] as const)('gives a %s booking of an event at %s: %s', (status, startsAt, expected) => {
    const booking = bookingWith({ status });
    const event = eventWith({ startsAt: new Date(startsAt) });

    const result = canCancel(booking, event, NOW);

    expect(result).toBe(expected);
  });
});
