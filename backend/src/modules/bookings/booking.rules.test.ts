import { describe, expect, it } from 'vitest';

import type { Event } from '../../db/schema.js';
import { assertCanBook } from './booking.rules.js';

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
});
