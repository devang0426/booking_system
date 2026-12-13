import { DrizzleQueryError } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { fixedClock } from '../../../test/helpers/clock.js';
import { EventCodeTakenError, EventHasBookingsError } from '../../shared/errors.js';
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

// What Postgres raises when an event is deleted while a booking still points at it.
function bookingStillReferencesEvent(): DrizzleQueryError {
  const cause = Object.assign(
    new Error('update or delete on table "events" violates foreign key'),
    {
      code: '23503',
      constraint: 'bookings_event_id_events_id_fk',
    },
  );

  return new DrizzleQueryError('delete from "events" ...', [], cause);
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

describe('EventsService.deleteEvent', () => {
  it('throws EventHasBookingsError when a booking arrives between the check and the delete', async () => {
    // hasConfirmedBookings saw none, but a booking was made before the delete ran.
    const events = {
      hasConfirmedBookings: async () => false,
      delete: async () => {
        throw bookingStillReferencesEvent();
      },
    } as unknown as EventsRepository;
    const service = new EventsService(events, fixedClock('2026-12-01T00:00:00.000Z'));

    const deletion = service.deleteEvent('00000000-0000-4000-8000-000000000001');

    await expect(deletion).rejects.toBeInstanceOf(EventHasBookingsError);
  });
});
