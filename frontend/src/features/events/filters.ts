import type { EventSearch } from '../../api/events';
import { CATEGORIES, type Category } from '../../api/types';
import { rupeesToPaise } from '../../lib/money';

/**
 * Filters as the URL and the form hold them: text as typed, dates as YYYY-MM-DD and
 * prices in rupees. That keeps a shared link readable.
 */
export type EventFilters = {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
};

export type FilterErrors = Partial<Record<'minPrice' | 'maxPrice' | 'to', string>>;

const FILTER_KEYS = ['name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The local midnight starting a YYYY-MM-DD day, or null if it isn't a real date. */
function parseDay(text: string): Date | null {
  const match = DATE_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);

  // new Date rolls 2026-13-01 over into 2027; a real date keeps its parts.
  const isRealDate = date.getMonth() === month - 1 && date.getDate() === day;
  return isRealDate ? date : null;
}

function endOfDay(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);
}

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/** Reads filters from the URL, dropping any value that isn't valid. */
export function filtersFromSearchParams(params: URLSearchParams): EventFilters {
  const filters: EventFilters = {};
  const text = (key: string) => params.get(key)?.trim() || undefined;

  filters.name = text('name');
  filters.venue = text('venue');

  const category = text('category');
  if (category && isCategory(category)) {
    filters.category = category;
  }
  for (const key of ['from', 'to'] as const) {
    const day = text(key);
    if (day && parseDay(day)) {
      filters[key] = day;
    }
  }
  for (const key of ['minPrice', 'maxPrice'] as const) {
    const price = text(key);
    if (price && rupeesToPaise(price) !== null) {
      filters[key] = price;
    }
  }

  return withoutEmpty(filters);
}

/** Writes filters to a URL query, leaving out empty ones. */
export function toSearchParams(filters: EventFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key]?.trim();
    if (value) {
      params.set(key, value);
    }
  }
  return params;
}

export function hasFilters(filters: EventFilters): boolean {
  return FILTER_KEYS.some((key) => Boolean(filters[key]?.trim()));
}

/** Turns valid filters into the API's search query: whole days as ISO times, rupees as paise. */
export function toSearchQuery(filters: EventFilters): EventSearch {
  const from = filters.from ? parseDay(filters.from) : null;
  const to = filters.to ? parseDay(filters.to) : null;
  const minPrice = filters.minPrice ? rupeesToPaise(filters.minPrice) : null;
  const maxPrice = filters.maxPrice ? rupeesToPaise(filters.maxPrice) : null;

  return withoutEmpty({
    name: filters.name?.trim() || undefined,
    venue: filters.venue?.trim() || undefined,
    category: filters.category,
    from: from?.toISOString(),
    to: to ? endOfDay(to).toISOString() : undefined,
    minPrice: minPrice ?? undefined,
    maxPrice: maxPrice ?? undefined,
  });
}

/** Errors the form shows under a field. Empty when the filters can be searched. */
export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {};
  const minPrice = filters.minPrice?.trim() ? rupeesToPaise(filters.minPrice) : undefined;
  const maxPrice = filters.maxPrice?.trim() ? rupeesToPaise(filters.maxPrice) : undefined;

  if (minPrice === null) {
    errors.minPrice = 'Enter an amount, like 500 or 499.50.';
  }
  if (maxPrice === null) {
    errors.maxPrice = 'Enter an amount, like 500 or 499.50.';
  } else if (typeof minPrice === 'number' && maxPrice !== undefined && maxPrice < minPrice) {
    errors.maxPrice = 'Must be at least the min price.';
  }

  const from = filters.from ? parseDay(filters.from) : null;
  const to = filters.to ? parseDay(filters.to) : null;
  if (from && to && to < from) {
    errors.to = 'Must be on or after the from date.';
  }

  return errors;
}

function withoutEmpty<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T;
}
