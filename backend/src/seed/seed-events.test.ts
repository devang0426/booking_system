import { describe, expect, it } from 'vitest';

import { buildSeedEvents } from './seed-events.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Different times of day, so "tomorrow at 7 pm IST" is checked from late at night too.
const nows = [
  new Date('2026-12-13T00:00:00Z'),
  new Date('2026-12-13T12:00:00Z'),
  new Date('2026-12-13T23:59:00Z'),
];

describe('buildSeedEvents', () => {
  it.each(nows)('puts every event in the future, within 60 days of %s', (now) => {
    const events = buildSeedEvents(now);

    for (const event of events) {
      expect(event.startsAt.getTime()).toBeGreaterThan(now.getTime());
      expect(event.startsAt.getTime() - now.getTime()).toBeLessThanOrEqual(60 * DAY);
    }
  });

  it('gives unique, uppercase codes the API would accept', () => {
    const codes = buildSeedEvents(nows[0]).map((event) => event.code);

    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z0-9-]{3,20}$/);
    }
  });

  it('makes about 12 events across all 4 categories', () => {
    const events = buildSeedEvents(nows[0]);

    expect(events.length).toBeGreaterThanOrEqual(12);
    expect(new Set(events.map((event) => event.category))).toEqual(
      new Set(['concert', 'conference', 'sports', 'theatre']),
    );
  });

  it('includes one sold-out event, one with fewer than 10 seats, and one starting within 2 hours', () => {
    const now = nows[1];
    const events = buildSeedEvents(now);

    expect(events.filter((event) => event.seatsAvailable === 0)).toHaveLength(1);
    expect(
      events.filter((event) => event.seatsAvailable > 0 && event.seatsAvailable < 10),
    ).toHaveLength(1);
    expect(
      events.filter((event) => event.startsAt.getTime() - now.getTime() <= 2 * HOUR),
    ).toHaveLength(1);
  });

  it('prices in whole paise, never negative', () => {
    for (const event of buildSeedEvents(nows[0])) {
      expect(Number.isInteger(event.ticketPrice)).toBe(true);
      expect(event.ticketPrice).toBeGreaterThanOrEqual(0);
    }
  });
});
