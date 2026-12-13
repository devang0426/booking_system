import { describe, expect, it } from 'vitest';

import { validateEventForm } from './eventFormValidation';
import type { EventFormValues } from './eventFormValues';

const now = new Date(2026, 11, 13, 12, 0);

const good: EventFormValues = {
  code: 'JAZZ-01',
  name: 'Jazz Night',
  venue: 'Blue Frog',
  category: 'concert',
  startsAt: '2026-12-20T19:30',
  ticketPrice: '1499.50',
  seatsAvailable: '120',
};

describe('validateEventForm', () => {
  it('accepts a good new event', () => {
    expect(validateEventForm(good, 'create', now)).toEqual({});
  });

  it('asks for every required field', () => {
    const empty: EventFormValues = {
      code: '',
      name: ' ',
      venue: '',
      category: '',
      startsAt: '',
      ticketPrice: '',
      seatsAvailable: '',
    };

    expect(validateEventForm(empty, 'create', now)).toEqual({
      code: 'Enter an event code.',
      name: 'Enter a name.',
      venue: 'Enter a venue.',
      category: 'Choose a category.',
      startsAt: 'Choose a date and time.',
      ticketPrice: 'Enter a price.',
      seatsAvailable: 'Enter the number of seats.',
    });
  });

  it('rejects a code that is not 3 to 20 letters, digits or dashes', () => {
    expect(validateEventForm({ ...good, code: 'a!' }, 'create', now)).toEqual({
      code: 'Use 3 to 20 letters, digits or dashes.',
    });
  });

  it('rejects a negative price and a price that is not an amount', () => {
    expect(validateEventForm({ ...good, ticketPrice: '-5' }, 'create', now)).toEqual({
      ticketPrice: "The price can't be negative.",
    });
    expect(validateEventForm({ ...good, ticketPrice: '12.345' }, 'create', now)).toEqual({
      ticketPrice: 'Enter an amount, like 499 or 499.50.',
    });
  });

  it('rejects a start time that is not in the future', () => {
    expect(validateEventForm({ ...good, startsAt: '2026-12-13T12:00' }, 'create', now)).toEqual({
      startsAt: 'The event must start in the future.',
    });
  });

  it('rejects seats that are not a whole number of 0 or more', () => {
    for (const seatsAvailable of ['-1', '1.5', 'ten']) {
      expect(validateEventForm({ ...good, seatsAvailable }, 'create', now)).toEqual({
        seatsAvailable: 'Enter a whole number of seats, 0 or more.',
      });
    }
  });

  it('ignores seats when editing, since seats change only through Add seats', () => {
    expect(validateEventForm({ ...good, seatsAvailable: '' }, 'edit', now)).toEqual({});
  });
});
