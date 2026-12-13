import { describe, expect, it } from 'vitest';

import { formatEventDate } from './dates';

describe('formatEventDate', () => {
  it('shows the day, date and time in local time', () => {
    const iso = new Date(2026, 11, 20, 19, 30).toISOString();

    expect(formatEventDate(iso)).toBe('Sun, 20 Dec · 7:30 PM');
  });

  it('shows a morning time with AM', () => {
    const iso = new Date(2026, 0, 3, 9, 5).toISOString();

    expect(formatEventDate(iso)).toBe('Sat, 3 Jan · 9:05 AM');
  });
});
