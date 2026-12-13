import type { EventSearch } from './events';

// TanStack Query keys in one place, so a mutation can refresh another module's queries.

export const eventKeys = {
  all: ['events'] as const,
  list: (search?: EventSearch) => ['events', search ?? 'upcoming'] as const,
};

export const bookingKeys = {
  all: ['bookings'] as const,
  mine: () => ['bookings', 'me'] as const,
};
