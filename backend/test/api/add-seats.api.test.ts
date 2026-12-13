import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { EventsRepository } from '../../src/modules/events/events.repository.js';
import { createTestApp } from '../helpers/app.js';
import { createTestAdmin, createTestUser } from '../helpers/auth.js';
import { fixedClock } from '../helpers/clock.js';
import { cleanup, insertEvent } from '../helpers/factory.js';

const app = createTestApp({ clock: fixedClock('2026-12-01T00:00:00.000Z') });

function addSeats(token: string, eventId: string, body: Record<string, unknown>) {
  return request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('POST /api/events/:id/add-seats', () => {
  it('returns 200 with the event, its seats raised by the number added', async () => {
    const { token } = await createTestAdmin();
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(token, event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: event.id, seatsAvailable: 60 });
  });

  it.each([
    ['zero seats', 0],
    ['negative seats', -5],
    ['fractional seats', 2.5],
    ['more than 10000 seats', 10001],
  ])('returns 400 VALIDATION_FAILED for %s, and leaves the seats alone', async (_case, seats) => {
    const { token } = await createTestAdmin();
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(token, event.id, { seats });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field: 'seats', message: expect.any(String) }]);
    expect(await new EventsRepository(db).findById(event.id)).toMatchObject({ seatsAvailable: 10 });
  });

  it('returns 403 FORBIDDEN for a user, and leaves the seats alone', async () => {
    const { token } = await createTestUser();
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(token, event.id, { seats: 50 });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(await new EventsRepository(db).findById(event.id)).toMatchObject({ seatsAvailable: 10 });
  });

  it('returns 404 NOT_FOUND for an event that does not exist', async () => {
    const { token } = await createTestAdmin();

    const response = await addSeats(token, randomUUID(), { seats: 50 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
