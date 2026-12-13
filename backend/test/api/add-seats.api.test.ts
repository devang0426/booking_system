import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { createTestApp } from '../helpers/app.js';
import { createTestAdmin } from '../helpers/auth.js';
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
});
