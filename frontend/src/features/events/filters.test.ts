import { describe, expect, it } from 'vitest';

import {
  type EventFilters,
  filtersFromSearchParams,
  hasFilters,
  toSearchParams,
  toSearchQuery,
  validateFilters,
} from './filters';

const allFilters: EventFilters = {
  name: 'jazz',
  venue: 'Mumbai',
  category: 'concert',
  from: '2026-12-20',
  to: '2026-12-31',
  minPrice: '499.5',
  maxPrice: '2000',
};

describe('toSearchParams and filtersFromSearchParams', () => {
  it('round-trip every filter', () => {
    const params = toSearchParams(allFilters);

    expect(filtersFromSearchParams(params)).toEqual(allFilters);
  });

  it('leave out empty filters', () => {
    expect(toSearchParams({ name: 'jazz', venue: '' }).toString()).toBe('name=jazz');
  });

  it('drop values from the URL that are not valid', () => {
    const params = new URLSearchParams(
      'category=opera&from=20-12-2026&to=2026-13-01&minPrice=cheap&name=%20%20',
    );

    expect(filtersFromSearchParams(params)).toEqual({});
  });
});

describe('hasFilters', () => {
  it('is false with no filters', () => {
    expect(hasFilters({})).toBe(false);
  });

  it('is true with any filter', () => {
    expect(hasFilters({ category: 'sports' })).toBe(true);
  });
});

describe('toSearchQuery', () => {
  it('turns dates into the start and end of those days in local time', () => {
    const query = toSearchQuery({ from: '2026-12-20', to: '2026-12-31' });

    expect(query.from).toBe(new Date(2026, 11, 20, 0, 0, 0, 0).toISOString());
    expect(query.to).toBe(new Date(2026, 11, 31, 23, 59, 59, 999).toISOString());
  });

  it('turns rupees into paise', () => {
    expect(toSearchQuery({ minPrice: '499.5', maxPrice: '2000' })).toEqual({
      minPrice: 49950,
      maxPrice: 200000,
    });
  });

  it('passes text and category through', () => {
    expect(toSearchQuery({ name: 'jazz', venue: 'Pune', category: 'theatre' })).toEqual({
      name: 'jazz',
      venue: 'Pune',
      category: 'theatre',
    });
  });
});

describe('validateFilters', () => {
  it('accepts good filters', () => {
    expect(validateFilters(allFilters)).toEqual({});
  });

  it('rejects a price that is not an amount', () => {
    expect(validateFilters({ minPrice: 'abc' })).toEqual({
      minPrice: 'Enter an amount, like 500 or 499.50.',
    });
  });

  it('rejects a max price below the min price', () => {
    expect(validateFilters({ minPrice: '500', maxPrice: '100' })).toEqual({
      maxPrice: 'Must be at least the min price.',
    });
  });

  it('rejects a to date before the from date', () => {
    expect(validateFilters({ from: '2026-12-20', to: '2026-12-19' })).toEqual({
      to: 'Must be on or after the from date.',
    });
  });
});
