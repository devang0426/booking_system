import { DrizzleQueryError } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { fixedClock } from '../../../test/helpers/clock.js';
import { EventCodeTakenError } from '../../shared/errors.js';
import type { EventsRepository } from './events.repository.js';
import { EventsService } from './events.service.js';

// What Postgres raises when a second insert reaches the unique index.
function uniqueCodeViolation(): DrizzleQueryError {
  const cause = Object.assign(new Error('duplicate key value violates unique constraint'), {
    code: '23505',
    constraint: 'events_code_unique',
  });

  return new DrizzleQueryError('insert into "events" ...', [], cause);
}

const eventInput = {
  code: 'JAZZ-01',
  name: 'Jazz Night',
  venue: 'Blue Frog, Mumbai',
  category: 'concert' as const,
  startsAt: new Date('2027-03-01T19:30:00.000Z'),
  ticketPrice: 150000,
  seatsAvailable: 120,
};

describe('EventsService.createEvent', () => {
  it('throws EventCodeTakenError when another request takes the code first', async () => {
    // findByCode saw no event, but the insert lost the race at the unique index.
    const events = {
      findByCode: async () => undefined,
      create: async () => {
        throw uniqueCodeViolation();
      },
    } as unknown as EventsRepository;
    const service = new EventsService(events, fixedClock('2026-12-01T00:00:00.000Z'));

    const create = service.createEvent(eventInput);

    await expect(create).rejects.toBeInstanceOf(EventCodeTakenError);
  });
});
