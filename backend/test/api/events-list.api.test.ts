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

async function searchEvents(query: Record<string, string>) {
  const { token } = await createTestUser();

  return request(app)
    .get('/api/events/search')
    .query(query)
    .set('Authorization', `Bearer ${token}`);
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

  it('returns events soonest first', async () => {
    const tag = uniqueTag();
    // Inserted out of date order, so insertion order can't pass this by luck.
    await insertEvent({ name: `${tag} Third`, startsAt: new Date('2027-03-01T18:00:00.000Z') });
    await insertEvent({ name: `${tag} First`, startsAt: new Date('2027-01-01T18:00:00.000Z') });
    await insertEvent({ name: `${tag} Second`, startsAt: new Date('2027-02-01T18:00:00.000Z') });

    const response = await listEvents();

    expect(namesWithTag(response.body.events, tag)).toEqual([
      `${tag} First`,
      `${tag} Second`,
      `${tag} Third`,
    ]);
  });

  it('still lists a sold-out future event, with no seats available', async () => {
    const tag = uniqueTag();
    const soldOut = await insertEvent({ name: `${tag} Sold out`, seatsAvailable: 0 });

    const response = await listEvents();

    const listed = response.body.events.find((event: { id: string }) => event.id === soldOut.id);
    expect(listed).toMatchObject({ name: `${tag} Sold out`, seatsAvailable: 0 });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('GET /api/events/search', () => {
  it('matches part of the name, ignoring case', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Late Night JAZZ` });
    await insertEvent({ name: `${tag} Rock Evening` });

    const response = await searchEvents({ name: 'jazz' });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Late Night JAZZ`]);
  });

  it('matches part of the venue, ignoring case', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} At the club`, venue: 'Blue FROG, Mumbai' });
    await insertEvent({ name: `${tag} At the stadium`, venue: 'Wankhede Stadium' });

    const response = await searchEvents({ venue: 'frog' });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} At the club`]);
  });

  it('returns only events in the given category', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Cricket final`, category: 'sports' });
    await insertEvent({ name: `${tag} Jazz night`, category: 'concert' });

    const response = await searchEvents({ category: 'sports' });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Cricket final`]);
    for (const event of response.body.events) {
      expect(event.category).toBe('sports');
    }
  });

  it('returns events from "from" to "to", including both ends', async () => {
    const tag = uniqueTag();
    const from = '2027-01-01T10:00:00.000Z';
    const to = '2027-01-31T10:00:00.000Z';
    await insertEvent({ name: `${tag} Before`, startsAt: new Date('2027-01-01T09:59:59.000Z') });
    await insertEvent({ name: `${tag} At from`, startsAt: new Date(from) });
    await insertEvent({ name: `${tag} Inside`, startsAt: new Date('2027-01-15T10:00:00.000Z') });
    await insertEvent({ name: `${tag} At to`, startsAt: new Date(to) });
    await insertEvent({ name: `${tag} After`, startsAt: new Date('2027-01-31T10:00:01.000Z') });

    const response = await searchEvents({ from, to });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([
      `${tag} At from`,
      `${tag} Inside`,
      `${tag} At to`,
    ]);
  });

  it('returns events priced from minPrice to maxPrice, including both ends', async () => {
    const tag = uniqueTag();
    const prices = [
      ['Below', 39999],
      ['At min', 40000],
      ['Inside', 50000],
      ['At max', 60000],
      ['Above', 60001],
    ] as const;
    for (const [index, [label, ticketPrice]] of prices.entries()) {
      // A day apart, so "soonest first" gives a fixed order.
      const startsAt = new Date(Date.UTC(2027, 0, index + 1, 18));
      await insertEvent({ name: `${tag} ${label}`, ticketPrice, startsAt });
    }

    const response = await searchEvents({ minPrice: '40000', maxPrice: '60000' });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([
      `${tag} At min`,
      `${tag} Inside`,
      `${tag} At max`,
    ]);
  });

  it('treats maxPrice=0 as a filter for free events', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Free`, ticketPrice: 0 });
    await insertEvent({ name: `${tag} Paid`, ticketPrice: 100 });

    const response = await searchEvents({ maxPrice: '0' });

    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Free`]);
  });

  it('combines several filters with AND', async () => {
    const tag = uniqueTag();
    const match = { venue: 'NSCI Dome', category: 'sports', ticketPrice: 50000 } as const;
    await insertEvent({ name: `${tag} Match`, ...match });
    await insertEvent({ name: `${tag} Wrong venue`, ...match, venue: 'Other Hall' });
    await insertEvent({ name: `${tag} Wrong category`, ...match, category: 'concert' });
    await insertEvent({ name: `${tag} Too expensive`, ...match, ticketPrice: 90000 });

    const response = await searchEvents({
      name: tag,
      venue: 'nsci',
      category: 'sports',
      maxPrice: '60000',
    });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Match`]);
  });

  it('never returns past events, even inside the date range', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Past`, startsAt: new Date('2026-11-15T18:00:00.000Z') });
    await insertEvent({ name: `${tag} Future`, startsAt: new Date('2026-12-15T18:00:00.000Z') });

    const response = await searchEvents({
      name: tag,
      from: '2026-11-01T00:00:00.000Z',
      to: '2026-12-31T00:00:00.000Z',
    });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} Future`]);
  });

  // Each decoy would match if the character were read as a LIKE wildcard or escape.
  it.each([
    ['%', '100% Live', '100 Live'],
    ['_', 'A_B', 'AXB'],
    ['\\', 'C:\\D', 'C:D'],
  ])('treats %s in the name as a plain character', async (_char, literal, decoy) => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} ${literal}` });
    await insertEvent({ name: `${tag} ${decoy}` });

    const response = await searchEvents({ name: `${tag} ${literal}` });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([`${tag} ${literal}`]);
  });

  it.each([
    [
      '"from" after "to"',
      { from: '2027-02-01T00:00:00.000Z', to: '2027-01-01T00:00:00.000Z' },
      'to',
    ],
    ['minPrice above maxPrice', { minPrice: '60000', maxPrice: '40000' }, 'maxPrice'],
    ['a category that does not exist', { category: 'opera' }, 'category'],
    ['a price that is not a number', { minPrice: 'abc' }, 'minPrice'],
    ['a fractional price', { maxPrice: '99.5' }, 'maxPrice'],
    ['a negative price', { minPrice: '-1' }, 'minPrice'],
    ['a date that is not ISO', { from: 'next friday' }, 'from'],
    [
      'a bad "from" with a good "to"',
      { from: 'next friday', to: '2027-01-01T00:00:00.000Z' },
      'from',
    ],
    ['a bad "to" with a good "from"', { from: '2027-01-01T00:00:00.000Z', to: 'soon' }, 'to'],
    ['a fractional maxPrice below minPrice', { minPrice: '100', maxPrice: '99.5' }, 'maxPrice'],
    ['a blank name', { name: '   ' }, 'name'],
    ['a name over 100 characters', { name: 'a'.repeat(101) }, 'name'],
    ['a blank venue', { venue: '   ' }, 'venue'],
    ['a venue over 100 characters', { venue: 'a'.repeat(101) }, 'venue'],
  ])('returns 400 VALIDATION_FAILED for %s', async (_case, query, field) => {
    const response = await searchEvents(query);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toEqual([{ field, message: expect.any(String) }]);
  });

  it('allows ranges whose two ends are equal', async () => {
    const tag = uniqueTag();
    const startsAt = '2027-01-10T18:00:00.000Z';
    await insertEvent({ name: tag, startsAt: new Date(startsAt), ticketPrice: 50000 });

    const response = await searchEvents({
      from: startsAt,
      to: startsAt,
      minPrice: '50000',
      maxPrice: '50000',
    });

    expect(response.status).toBe(200);
    expect(namesWithTag(response.body.events, tag)).toEqual([tag]);
  });

  it('returns the same events as the list when no filters are given', async () => {
    const tag = uniqueTag();
    await insertEvent({ name: `${tag} Later`, startsAt: new Date('2027-02-01T18:00:00.000Z') });
    await insertEvent({ name: `${tag} Sooner`, startsAt: new Date('2027-01-01T18:00:00.000Z') });
    await insertEvent({ name: `${tag} Past`, startsAt: new Date('2026-11-01T18:00:00.000Z') });

    const listed = await listEvents();
    const searched = await searchEvents({});

    expect(searched.status).toBe(200);
    expect(namesWithTag(searched.body.events, tag)).toEqual([`${tag} Sooner`, `${tag} Later`]);
    expect(namesWithTag(searched.body.events, tag)).toEqual(namesWithTag(listed.body.events, tag));
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
