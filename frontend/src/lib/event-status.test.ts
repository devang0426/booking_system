import { describe, expect, it } from 'vitest';

import { getEventStatus } from './event-status';

const now = new Date('2026-12-20T12:00:00Z');
const later = '2026-12-21T19:30:00Z';

describe('getEventStatus', () => {
  it('is sold out at 0 seats', () => {
    expect(getEventStatus({ startsAt: later, seatsAvailable: 0 }, now)).toBe('sold-out');
  });

  it('is few left from 1 to 10 seats', () => {
    expect(getEventStatus({ startsAt: later, seatsAvailable: 1 }, now)).toBe('few-left');
    expect(getEventStatus({ startsAt: later, seatsAvailable: 10 }, now)).toBe('few-left');
  });

  it('is available above 10 seats', () => {
    expect(getEventStatus({ startsAt: later, seatsAvailable: 11 }, now)).toBe('available');
  });

  it('is started from the start time on, whatever the seats', () => {
    const startsNow = now.toISOString();

    expect(getEventStatus({ startsAt: startsNow, seatsAvailable: 50 }, now)).toBe('started');
    expect(getEventStatus({ startsAt: startsNow, seatsAvailable: 5 }, now)).toBe('started');
    expect(getEventStatus({ startsAt: '2026-12-19T00:00:00Z', seatsAvailable: 0 }, now)).toBe(
      'started',
    );
  });
});
