import { eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { events } from '../../src/db/schema.js';
import {
  cleanup,
  insertBooking,
  insertEvent,
  insertUser,
  uniqueSuffix,
} from '../helpers/factory.js';

// Postgres error codes, so each test fails only for the constraint it targets.
const CHECK_VIOLATION = '23514';
const UNIQUE_VIOLATION = '23505';
const RESTRICT_VIOLATION = '23001';

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('database constraints', () => {
  it('rejects an event with negative seats available', async () => {
    const insert = insertEvent({ seatsAvailable: -1 });

    await expect(insert).rejects.toMatchObject({
      cause: { code: CHECK_VIOLATION, constraint: 'events_seats_available_check' },
    });
  });

  it('rejects two events whose codes differ only in case', async () => {
    const code = `case-${uniqueSuffix()}`;
    await insertEvent({ code: code.toLowerCase() });

    const insertDuplicate = insertEvent({ code: code.toUpperCase() });

    await expect(insertDuplicate).rejects.toMatchObject({
      cause: { code: UNIQUE_VIOLATION, constraint: 'events_code_unique' },
    });
  });

  it('rejects a booking with zero tickets', async () => {
    const user = await insertUser();
    const event = await insertEvent();

    const insert = insertBooking({ userId: user.id, eventId: event.id, tickets: 0 });

    await expect(insert).rejects.toMatchObject({
      cause: { code: CHECK_VIOLATION, constraint: 'bookings_tickets_check' },
    });
  });

  it('rejects deleting an event that still has a booking', async () => {
    const user = await insertUser();
    const event = await insertEvent();
    await insertBooking({ userId: user.id, eventId: event.id });

    const deleteEvent = db.delete(events).where(eq(events.id, event.id));

    await expect(deleteEvent).rejects.toMatchObject({
      cause: { code: RESTRICT_VIOLATION, constraint: 'bookings_event_id_events_id_fk' },
    });
  });
});
