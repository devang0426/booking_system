import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { createTestApp } from '../helpers/app.js';
import { createTestUser } from '../helpers/auth.js';
import { fixedClock } from '../helpers/clock.js';
import { cleanup, insertBooking, insertEvent } from '../helpers/factory.js';

// "Now" for every test. Events start after it unless a test says otherwise.
const NOW = '2026-12-01T00:00:00.000Z';
const app = createTestApp({ clock: fixedClock(NOW) });

function myBookings(token: string) {
  return request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('GET /api/bookings/me', () => {
  // Each test user is new, so their whole list is theirs to assert on.
  it("returns only the caller's bookings, newest first", async () => {
    const me = await createTestUser();
    const someoneElse = await createTestUser();
    const event = await insertEvent();
    const older = await insertBooking({
      userId: me.user.id,
      eventId: event.id,
      bookedAt: new Date('2026-11-01T10:00:00.000Z'),
    });
    const newer = await insertBooking({
      userId: me.user.id,
      eventId: event.id,
      bookedAt: new Date('2026-11-20T10:00:00.000Z'),
    });
    await insertBooking({ userId: someoneElse.user.id, eventId: event.id });

    const response = await myBookings(me.token);

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((booking: { id: string }) => booking.id)).toEqual([
      newer.id,
      older.id,
    ]);
  });

  it("includes each booking's event summary and whether it can be cancelled", async () => {
    const me = await createTestUser();
    const upcoming = await insertEvent({ startsAt: new Date('2027-01-10T18:00:00.000Z') });
    const started = await insertEvent({ startsAt: new Date('2026-11-10T18:00:00.000Z') });
    const upcomingBooking = await insertBooking({
      userId: me.user.id,
      eventId: upcoming.id,
      tickets: 2,
      totalPrice: 100000,
      bookedAt: new Date('2026-11-20T10:00:00.000Z'),
    });
    await insertBooking({
      userId: me.user.id,
      eventId: started.id,
      bookedAt: new Date('2026-11-01T10:00:00.000Z'),
    });

    const response = await myBookings(me.token);

    const [first, second] = response.body.bookings;
    expect(first).toEqual({
      id: upcomingBooking.id,
      userId: me.user.id,
      eventId: upcoming.id,
      tickets: 2,
      totalPrice: 100000,
      status: 'confirmed',
      bookedAt: '2026-11-20T10:00:00.000Z',
      cancelledAt: null,
      event: {
        id: upcoming.id,
        code: upcoming.code,
        name: upcoming.name,
        venue: upcoming.venue,
        startsAt: '2027-01-10T18:00:00.000Z',
      },
      canCancel: true,
    });
    expect(second).toMatchObject({ event: { id: started.id }, canCancel: false });
  });

  it('returns an empty list for a user with no bookings', async () => {
    const me = await createTestUser();

    const response = await myBookings(me.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
