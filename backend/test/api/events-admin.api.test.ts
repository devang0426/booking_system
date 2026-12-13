import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { bookings } from '../../src/db/schema.js';
import { EventsRepository } from '../../src/modules/events/events.repository.js';
import { createTestAdmin, createTestUser } from '../helpers/auth.js';
import { createTestApp } from '../helpers/app.js';
import { fixedClock } from '../helpers/clock.js';
import {
  cleanup,
  created,
  insertBooking,
  insertEvent,
  insertUser,
  uniqueSuffix,
} from '../helpers/factory.js';

// "Now" for every test. Events in the bodies below start after it.
const app = createTestApp({ clock: fixedClock('2026-12-01T00:00:00.000Z') });

function newEventBody() {
  return {
    code: `JAZZ-${uniqueSuffix()}`.toUpperCase(),
    name: 'Jazz Night',
    venue: 'Blue Frog, Mumbai',
    category: 'concert',
    startsAt: '2027-03-01T19:30:00.000Z',
    ticketPrice: 150000,
    seatsAvailable: 120,
  };
}

// Creates through the API and records the event, so cleanup() removes it.
async function createEvent(token: string | undefined, body: Record<string, unknown>) {
  const post = request(app).post('/api/events');
  if (token) {
    post.set('Authorization', `Bearer ${token}`);
  }
  const response = await post.send(body);
  const eventId: unknown = response.body?.event?.id;
  if (typeof eventId === 'string') {
    created.eventIds.push(eventId);
  }

  return response;
}

function updateEvent(token: string, id: string, body: Record<string, unknown>) {
  return request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${token}`).send(body);
}

// Every editable field, as PUT replaces them all. Seats are not editable here.
function editableFields(body: ReturnType<typeof newEventBody>) {
  const { seatsAvailable: _seats, ...fields } = body;

  return fields;
}

function deleteEvent(token: string, id: string) {
  return request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('POST /api/events', () => {
  it('returns 201 with the new event for an admin', async () => {
    const { token } = await createTestAdmin();
    const body = newEventBody();

    const response = await createEvent(token, body);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({ id: expect.any(String), ...body });
  });

  it('trims and uppercases the event code', async () => {
    const { token } = await createTestAdmin();
    const suffix = uniqueSuffix();

    const response = await createEvent(token, { ...newEventBody(), code: `  jazz-${suffix}  ` });

    expect(response.status).toBe(201);
    expect(response.body.event.code).toBe(`JAZZ-${suffix}`.toUpperCase());
  });

  it('returns 409 EVENT_CODE_TAKEN for a code that exists, in any case', async () => {
    const { token } = await createTestAdmin();
    const body = newEventBody();
    await createEvent(token, body);

    const response = await createEvent(token, { ...body, code: body.code.toLowerCase() });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it.each([
    ['a category that does not exist', { category: 'opera' }, 'category'],
    ['a negative price', { ticketPrice: -100 }, 'ticketPrice'],
    ['a fractional price', { ticketPrice: 99.5 }, 'ticketPrice'],
    ['negative seats', { seatsAvailable: -1 }, 'seatsAvailable'],
    ['an invalid startsAt', { startsAt: 'next friday' }, 'startsAt'],
    ['a missing name', { name: undefined }, 'name'],
    ['a code shorter than 3 characters', { code: 'AB' }, 'code'],
  ])('returns 400 VALIDATION_FAILED for %s', async (_case, change, field) => {
    const { token } = await createTestAdmin();

    const response = await createEvent(token, { ...newEventBody(), ...change });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toEqual([{ field, message: expect.any(String) }]);
  });

  it('returns 400 with a startsAt detail when the event starts before now', async () => {
    const { token } = await createTestAdmin();

    // The app's clock says 2026-12-01, so this is in the past.
    const response = await createEvent(token, {
      ...newEventBody(),
      startsAt: '2026-11-30T19:30:00.000Z',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toEqual([
      { field: 'startsAt', message: expect.any(String) },
    ]);
  });

  it('returns 403 FORBIDDEN for a user', async () => {
    const { token } = await createTestUser();

    const response = await createEvent(token, newEventBody());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 401 UNAUTHENTICATED without a token', async () => {
    const response = await createEvent(undefined, newEventBody());

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('PUT /api/events/:id', () => {
  it('returns 200 with the updated event for an admin', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent({ seatsAvailable: 50 });
    const changes = {
      ...editableFields(newEventBody()),
      name: 'Jazz Night, Encore',
      ticketPrice: 200000,
    };

    const response = await updateEvent(token, event.id, changes);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: event.id, ...changes, seatsAvailable: 50 });
  });

  it('accepts the event keeping its own code', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();

    const response = await updateEvent(token, event.id, {
      ...editableFields(newEventBody()),
      code: event.code.toLowerCase(),
    });

    expect(response.status).toBe(200);
    expect(response.body.event.code).toBe(event.code);
  });

  it("returns 409 EVENT_CODE_TAKEN when changing to another event's code", async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();
    const other = await insertEvent();

    const response = await updateEvent(token, event.id, {
      ...editableFields(newEventBody()),
      code: other.code,
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('returns 400 pointing to add-seats when the body includes seatsAvailable', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent({ seatsAvailable: 50 });

    const response = await updateEvent(token, event.id, { ...newEventBody(), seatsAvailable: 500 });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'seatsAvailable', message: 'Use add-seats to change seats.' },
    ]);
  });

  it("doesn't change the total price of existing bookings when the price changes", async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent({ ticketPrice: 50000 });
    const buyer = await insertUser();
    const booking = await insertBooking({
      userId: buyer.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 100000,
    });

    await updateEvent(token, event.id, { ...editableFields(newEventBody()), ticketPrice: 90000 });

    const [reread] = await db.select().from(bookings).where(eq(bookings.id, booking.id));
    expect(reread.totalPrice).toBe(100000);
  });

  it('returns 403 FORBIDDEN for a user', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent();

    const response = await updateEvent(token, event.id, editableFields(newEventBody()));

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 404 NOT_FOUND for an unknown ID', async () => {
    const { token } = await createTestAdmin();

    const response = await updateEvent(
      token,
      '00000000-0000-4000-8000-000000000000',
      editableFields(newEventBody()),
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 VALIDATION_FAILED for an ID that is not a uuid', async () => {
    const { token } = await createTestAdmin();

    const response = await updateEvent(token, 'not-a-uuid', editableFields(newEventBody()));

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field: 'id', message: expect.any(String) }]);
  });

  it('returns 400 with a startsAt detail when moving the event into the past', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();

    const response = await updateEvent(token, event.id, {
      ...editableFields(newEventBody()),
      startsAt: '2026-11-30T19:30:00.000Z',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'startsAt', message: expect.any(String) },
    ]);
  });
});

describe('DELETE /api/events/:id', () => {
  it('returns 204 for an admin, and the event is gone', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();

    const response = await deleteEvent(token, event.id);

    expect(response.status).toBe(204);
    expect(await new EventsRepository(db).findById(event.id)).toBeUndefined();
  });

  it('returns 404 NOT_FOUND for an unknown ID', async () => {
    const { token } = await createTestAdmin();

    const response = await deleteEvent(token, '00000000-0000-4000-8000-000000000000');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 403 FORBIDDEN for a user, and the event stays', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent();

    const response = await deleteEvent(token, event.id);

    expect(response.status).toBe(403);
    expect(await new EventsRepository(db).findById(event.id)).toBeDefined();
  });

  it('returns 409 EVENT_HAS_BOOKINGS for an event with a confirmed booking, and the event stays', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();
    const booker = await insertUser();
    await insertBooking({ userId: booker.id, eventId: event.id, status: 'confirmed' });

    const response = await deleteEvent(token, event.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await new EventsRepository(db).findById(event.id)).toBeDefined();
  });

  it('returns 204 for an event with only cancelled bookings, and removes them with it', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent();
    const booker = await insertUser();
    const cancelled = await insertBooking({
      userId: booker.id,
      eventId: event.id,
      status: 'cancelled',
      cancelledAt: new Date('2026-11-20T10:00:00.000Z'),
    });

    const response = await deleteEvent(token, event.id);

    expect(response.status).toBe(204);
    expect(await new EventsRepository(db).findById(event.id)).toBeUndefined();
    expect(await db.select().from(bookings).where(eq(bookings.id, cancelled.id))).toEqual([]);
  });
});
