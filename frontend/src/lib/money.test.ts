import { describe, expect, it } from 'vitest';

import { formatPrice, paiseToRupees, rupeesToPaise } from './money';

describe('formatPrice', () => {
  it('shows whole rupees without paise', () => {
    expect(formatPrice(149900)).toBe('₹1,499');
  });

  it('shows paise when they are not zero', () => {
    expect(formatPrice(149950)).toBe('₹1,499.50');
  });

  it('groups large amounts the Indian way', () => {
    expect(formatPrice(10000000)).toBe('₹1,00,000');
  });

  it('shows a free ticket as ₹0', () => {
    expect(formatPrice(0)).toBe('₹0');
  });
});

describe('rupeesToPaise', () => {
  it('turns rupees with one decimal into paise', () => {
    expect(rupeesToPaise('1499.5')).toBe(149950);
  });

  it('turns whole rupees and two decimals into paise', () => {
    expect(rupeesToPaise('1499')).toBe(149900);
    expect(rupeesToPaise('0.05')).toBe(5);
  });

  it('ignores spaces around the number', () => {
    expect(rupeesToPaise(' 250 ')).toBe(25000);
  });

  it('returns null for text that is not an amount', () => {
    expect(rupeesToPaise('abc')).toBeNull();
    expect(rupeesToPaise('')).toBeNull();
    expect(rupeesToPaise('-5')).toBeNull();
    expect(rupeesToPaise('1.234')).toBeNull();
    expect(rupeesToPaise('1e3')).toBeNull();
  });
});

describe('paiseToRupees', () => {
  it('writes whole rupees without decimals, for a form field', () => {
    expect(paiseToRupees(149900)).toBe('1499');
  });

  it('writes two decimals when there are paise', () => {
    expect(paiseToRupees(149950)).toBe('1499.50');
    expect(paiseToRupees(5)).toBe('0.05');
  });

  it('round-trips through rupeesToPaise', () => {
    expect(rupeesToPaise(paiseToRupees(123456))).toBe(123456);
  });
});
