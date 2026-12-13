import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { events } from '../../src/db/schema.js';
import { createTestApp } from '../helpers/app.js';
import { createTestUser } from '../helpers/auth.js';
import { fixedClock } from '../helpers/clock.js';
import { cleanup, insertBooking, insertEvent } from '../helpers/factory.js';

// "Now" for every test. Events start after it unless a test says otherwise.
const NOW = '2026-12-01T00:00:00.000Z';
const app = createTestApp({ clock: fixedClock(NOW) });

function cancel(token: string | undefined, bookingId: string) {
  const post = request(app).post(`/api/bookings/${bookingId}/cancel`);
  if (token) {
    post.set('Authorization', `Bearer ${token}`);
  }

  return post.send();
}

async function seatsOf(eventId: string): Promise<number> {
  const [event] = await db
    .select({ seatsAvailable: events.seatsAvailable })
    .from(events)
    .where(eq(events.id, eventId));

  return event.seatsAvailable;
}

// An owner with a confirmed booking of 2 tickets, for an event with 8 seats left.
async function bookedEvent(eventChanges: Parameters<typeof insertEvent>[0] = {}) {
  const owner = await createTestUser();
  const event = await insertEvent({ seatsAvailable: 8, ...eventChanges });
  const booking = await insertBooking({ userId: owner.user.id, eventId: event.id, tickets: 2 });

  return { owner, event, booking };
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking for its owner and gives the seats back', async () => {
    const { owner, event, booking } = await bookedEvent();

    const response = await cancel(owner.token, booking.id);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({
      id: booking.id,
      status: 'cancelled',
      cancelledAt: NOW,
    });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 409 BOOKING_ALREADY_CANCELLED the second time, and gives the seats back only once', async () => {
    const { owner, event, booking } = await bookedEvent();
    await cancel(owner.token, booking.id);

    const response = await cancel(owner.token, booking.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });
});
