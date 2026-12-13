import { describe, expect, it } from 'vitest';

import { makeEvent } from '../../test/factories';
import { type EventFormValues, toEventInput, toFormValues } from './eventFormValues';

const values: EventFormValues = {
  code: ' jazz-01 ',
  name: ' Jazz Night ',
  venue: ' Blue Frog ',
  category: 'concert',
  startsAt: '2026-12-20T19:30',
  ticketPrice: '1499.50',
  seatsAvailable: '120',
};

describe('toEventInput', () => {
  it('turns rupees into paise and the local date and time into ISO', () => {
    const input = toEventInput(values);

    expect(input.ticketPrice).toBe(149950);
    expect(input.startsAt).toBe(new Date(2026, 11, 20, 19, 30).toISOString());
  });

  it('trims the text fields and keeps the category', () => {
    expect(toEventInput(values)).toMatchObject({
      code: 'jazz-01',
      name: 'Jazz Night',
      venue: 'Blue Frog',
      category: 'concert',
    });
  });
});

describe('toFormValues', () => {
  it('prefills the edit form in local time and rupees, without seats', () => {
    const startsAt = new Date(2026, 11, 20, 19, 30).toISOString();
    const event = makeEvent({ code: 'JAZZ-01', startsAt, ticketPrice: 149950 });

    expect(toFormValues(event)).toEqual({
      code: 'JAZZ-01',
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: '2026-12-20T19:30',
      ticketPrice: '1499.50',
      seatsAvailable: '',
    });
  });
});
