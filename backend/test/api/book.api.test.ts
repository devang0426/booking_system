import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { events } from '../../src/db/schema.js';
import { createTestApp } from '../helpers/app.js';
import { createTestAdmin, createTestUser } from '../helpers/auth.js';
import { fixedClock } from '../helpers/clock.js';
import { cleanup, created, insertEvent } from '../helpers/factory.js';

// "Now" for every test. Events start after it unless a test says otherwise.
const NOW = '2026-12-01T00:00:00.000Z';
const app = createTestApp({ clock: fixedClock(NOW) });

// Books through the API and records the booking, so cleanup() removes it before its event.
async function book(token: string | undefined, eventId: string, body: Record<string, unknown>) {
  const post = request(app).post(`/api/events/${eventId}/book`);
  if (token) {
    post.set('Authorization', `Bearer ${token}`);
  }
  const response = await post.send(body);
  const bookingId: unknown = response.body?.booking?.id;
  if (typeof bookingId === 'string') {
    created.bookingIds.push(bookingId);
  }

  return response;
}

async function seatsOf(eventId: string): Promise<number> {
  const [event] = await db
    .select({ seatsAvailable: events.seatsAvailable })
    .from(events)
    .where(eq(events.id, eventId));

  return event.seatsAvailable;
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('POST /api/events/:id/book', () => {
  it('returns 201 with a confirmed booking priced by the server', async () => {
    const { user, token } = await createTestUser();
    const event = await insertEvent({ ticketPrice: 150000, seatsAvailable: 10 });

    const response = await book(token, event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toEqual({
      id: expect.any(String),
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 300000,
      status: 'confirmed',
      bookedAt: NOW,
      cancelledAt: null,
    });
  });

  it('lowers the seats available by exactly the tickets booked', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent({ seatsAvailable: 10 });

    await book(token, event.id, { tickets: 2 });

    expect(await seatsOf(event.id)).toBe(8);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -1 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['tickets as a string', { tickets: '2' }],
    ['missing tickets', {}],
  ])('returns 400 VALIDATION_FAILED for %s, and leaves the seats alone', async (_case, body) => {
    const { token } = await createTestUser();
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await book(token, event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toEqual([
      { field: 'tickets', message: expect.any(String) },
    ]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 409 NOT_ENOUGH_SEATS for more tickets than seats, and leaves the seats alone', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent({ seatsAvailable: 3 });

    const response = await book(token, event.id, { tickets: 4 });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 3 seats left. Choose 3 or fewer.',
    });
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('returns 409 EVENT_STARTED for an event that has started, and leaves the seats alone', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent({ startsAt: new Date(NOW), seatsAvailable: 10 });

    const response = await book(token, event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createTestUser();

    const response = await book(token, randomUUID(), { tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 VALIDATION_FAILED for an event ID that is not a uuid', async () => {
    const { token } = await createTestUser();

    const response = await book(token, 'not-a-uuid', { tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field: 'id', message: expect.any(String) }]);
  });

  it('returns 401 without a token, and leaves the seats alone', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await book(undefined, event.id, { tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('lets exactly one of two racing requests take the last seat', async () => {
    const first = await createTestUser();
    const second = await createTestUser();
    const event = await insertEvent({ seatsAvailable: 1 });

    const responses = await Promise.all([
      book(first.token, event.id, { tickets: 1 }),
      book(second.token, event.id, { tickets: 1 }),
    ]);

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('lets an admin book too', async () => {
    const { user, token } = await createTestAdmin();
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await book(token, event.id, { tickets: 1 });

    expect(response.status).toBe(201);
    expect(response.body.booking.userId).toBe(user.id);
  });
});
