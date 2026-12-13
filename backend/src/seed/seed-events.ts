import type { NewEvent } from '../db/schema.js';

/** A demo event, ready to insert. Codes are readable, so they never clash with tests' random ones. */
export type SeedEvent = Pick<
  NewEvent,
  'code' | 'name' | 'venue' | 'category' | 'ticketPrice' | 'seatsAvailable'
> & { startsAt: Date };

type When = { inDays: number; at: string } | { inMinutes: number };

type SeedEventTemplate = Omit<SeedEvent, 'startsAt'> & { when: When };

const MINUTE = 60 * 1000;
const IST_OFFSET_MINUTES = 5 * 60 + 30;

// Prices are whole paise: ₹1,499 is 149900.
const templates: SeedEventTemplate[] = [
  {
    code: 'JAZZ-MUM-01',
    name: 'Jazz Nights at the Blue Frog',
    venue: 'Blue Frog, Mumbai',
    category: 'concert',
    ticketPrice: 149900,
    seatsAvailable: 120,
    when: { inDays: 3, at: '20:30' },
  },
  {
    code: 'ROCK-BLR-01',
    name: 'Indie Rock Night',
    venue: 'Fandom, Bengaluru',
    category: 'concert',
    ticketPrice: 99900,
    // Sold out, to show the SOLD OUT stamp and a disabled Book button.
    seatsAvailable: 0,
    when: { inDays: 9, at: '19:00' },
  },
  {
    code: 'CARN-CHN-01',
    name: 'A Carnatic Evening',
    venue: 'The Music Academy, Chennai',
    category: 'concert',
    ticketPrice: 75000,
    seatsAvailable: 300,
    when: { inDays: 21, at: '18:30' },
  },
  {
    code: 'BEACH-GOA-01',
    name: 'Goa Beach Sessions',
    venue: 'Vagator Beach, Goa',
    category: 'concert',
    // Has paise, to show ₹2,499.50.
    ticketPrice: 249950,
    seatsAvailable: 800,
    when: { inDays: 45, at: '16:00' },
  },
  {
    code: 'REACT-BLR-01',
    name: 'React India Meetup',
    venue: 'NIMHANS Convention Centre, Bengaluru',
    category: 'conference',
    // Free, to show ₹0.
    ticketPrice: 0,
    seatsAvailable: 250,
    when: { inDays: 5, at: '10:00' },
  },
  {
    code: 'PROD-DEL-01',
    name: 'Product Leaders Summit',
    venue: 'India Habitat Centre, New Delhi',
    category: 'conference',
    ticketPrice: 399900,
    // Fewer than 10, to show "Only 8 left".
    seatsAvailable: 8,
    when: { inDays: 14, at: '09:30' },
  },
  {
    code: 'AI-HYD-01',
    name: 'Applied AI Day',
    venue: 'HICC, Hyderabad',
    category: 'conference',
    ticketPrice: 249900,
    seatsAvailable: 400,
    when: { inDays: 30, at: '10:00' },
  },
  {
    code: 'CRIC-MUM-01',
    name: 'T20 Exhibition Match',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    ticketPrice: 85000,
    seatsAvailable: 5000,
    when: { inDays: 7, at: '19:30' },
  },
  {
    code: 'FOOT-KOL-01',
    name: 'The Kolkata Derby',
    venue: 'Salt Lake Stadium, Kolkata',
    category: 'sports',
    ticketPrice: 49900,
    seatsAvailable: 20000,
    when: { inDays: 18, at: '17:00' },
  },
  {
    code: 'RUN-PUN-01',
    name: 'Pune Half Marathon',
    venue: 'Shaniwar Wada, Pune',
    category: 'sports',
    ticketPrice: 120000,
    seatsAvailable: 1500,
    when: { inDays: 40, at: '05:30' },
  },
  {
    code: 'PLAY-MUM-01',
    name: 'Hamlet, Retold',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    ticketPrice: 60000,
    seatsAvailable: 60,
    // Starts soon, so the STARTED state shows up during a demo. Re-seed before the demo.
    when: { inMinutes: 90 },
  },
  {
    code: 'COMEDY-DEL-01',
    name: 'Stand-up Comedy Special',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'theatre',
    ticketPrice: 79900,
    seatsAvailable: 350,
    when: { inDays: 11, at: '20:00' },
  },
  {
    code: 'KATHAK-JAI-01',
    name: 'Kathak Under the Stars',
    venue: 'Jawahar Kala Kendra, Jaipur',
    category: 'theatre',
    ticketPrice: 65000,
    seatsAvailable: 200,
    when: { inDays: 55, at: '19:00' },
  },
];

/** A time `inDays` days after `now`'s date in India, at `at` (HH:MM) India time. */
function atIndiaTime(now: Date, inDays: number, at: string): Date {
  const [hours, minutes] = at.split(':').map(Number);
  const nowInIndia = new Date(now.getTime() + IST_OFFSET_MINUTES * MINUTE);
  const wallClock = Date.UTC(
    nowInIndia.getUTCFullYear(),
    nowInIndia.getUTCMonth(),
    nowInIndia.getUTCDate() + inDays,
    hours,
    minutes,
  );

  return new Date(wallClock - IST_OFFSET_MINUTES * MINUTE);
}

function startTime(now: Date, when: When): Date {
  if ('inMinutes' in when) {
    return new Date(now.getTime() + when.inMinutes * MINUTE);
  }
  return atIndiaTime(now, when.inDays, when.at);
}

/** The demo events, dated from `now`, so a fresh seed never shows stale events. */
export function buildSeedEvents(now: Date): SeedEvent[] {
  return templates.map(({ when, ...event }) => ({ ...event, startsAt: startTime(now, when) }));
}
