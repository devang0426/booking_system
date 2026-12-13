import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, apiFetch } from './client';
import type { Booking, Category, Event } from './types';

/** `GET /api/events/search` query: ISO dates and whole paise. Every field is optional. */
export type EventSearch = {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
};

export type BookTicketsInput = { tickets: number };

export const eventKeys = {
  all: ['events'] as const,
  list: (search?: EventSearch) => ['events', search ?? 'upcoming'] as const,
};

const bookingKeys = { all: ['bookings'] as const };

/** Upcoming events, soonest first. */
export async function listEvents(): Promise<Event[]> {
  const { events } = await apiFetch<{ events: Event[] }>('/api/events');
  return events;
}

/** Upcoming events matching every given filter. */
export async function searchEvents(search: EventSearch): Promise<Event[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }

  const { events } = await apiFetch<{ events: Event[] }>(`/api/events/search?${params}`);
  return events;
}

export async function bookTickets(eventId: string, input: BookTicketsInput): Promise<Booking> {
  const { booking } = await apiFetch<{ booking: Booking }>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: input,
  });
  return booking;
}

/** The search when filters are given, the full upcoming list otherwise. */
export function useEvents(search?: EventSearch) {
  return useQuery({
    queryKey: eventKeys.list(search),
    queryFn: () => (search ? searchEvents(search) : listEvents()),
    // Keep the old cards on screen while new filters load, so the grid can animate.
    placeholderData: keepPreviousData,
  });
}

export function useBookTickets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, tickets }: BookTicketsInput & { eventId: string }) =>
      bookTickets(eventId, { tickets }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
      ]),
    onError: (error) => {
      // A 409 (too few seats, or started) means our copy of the event is out of date.
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      }
    },
  });
}
