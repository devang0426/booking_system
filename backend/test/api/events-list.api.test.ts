import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { createTestApp } from '../helpers/app.js';
import { createTestUser } from '../helpers/auth.js';
import { fixedClock } from '../helpers/clock.js';
import { cleanup, insertEvent, uniqueSuffix } from '../helpers/factory.js';

// "Now" for every test. Future events start after it, past events before it.
const NOW = '2026-12-01T00:00:00.000Z';
const app = createTestApp({ clock: fixedClock(NOW) });

type EventResponse = { name: string };

// The DB is shared, so each test tags its event names and only looks at its own events.
function uniqueTag(): string {
  return `T-${uniqueSuffix()}`;
}

function namesWithTag(events: EventResponse[], tag: string): string[] {
  return events.filter((event) => event.name.includes(tag)).map((event) => event.name);
}

async function listEvents() {
  const { token } = await createTestUser();

  return request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('GET /api/events', () => {
  it('returns future events and leaves out past ones', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Future`, startsAt: new Date('2027-01-10T18:00:00.000Z') });
    await insertEvent({ name: `${tag} Past`, startsAt: new Date('2026-11-01T18:00:00.000Z') });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Future`]);
  });
});
