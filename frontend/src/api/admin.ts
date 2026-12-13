import { useMutation, useQueryClient } from '@tanstack/react-query';

import { apiFetch } from './client';
import { eventKeys } from './query-keys';
import type { Category, Event } from './types';

/** What create and update send: an ISO start time and the price in whole paise. */
export type EventInput = {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: number;
};

export type CreateEventInput = EventInput & { seatsAvailable: number };

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const { event } = await apiFetch<{ event: Event }>('/api/events', {
    method: 'POST',
    body: input,
  });
  return event;
}

/** Replaces every editable field. Seats change only through addSeats. */
export async function updateEvent(id: string, input: EventInput): Promise<Event> {
  const { event } = await apiFetch<{ event: Event }>(`/api/events/${id}`, {
    method: 'PUT',
    body: input,
  });
  return event;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiFetch<void>(`/api/events/${id}`, { method: 'DELETE' });
}

export async function addSeats(id: string, seats: number): Promise<Event> {
  const { event } = await apiFetch<{ event: Event }>(`/api/events/${id}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
  return event;
}

/** Every admin change alters the events list, so each mutation refetches it. */
function useEventsMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useCreateEvent() {
  return useEventsMutation(createEvent);
}

export function useUpdateEvent() {
  return useEventsMutation(({ id, input }: { id: string; input: EventInput }) =>
    updateEvent(id, input),
  );
}

export function useDeleteEvent() {
  return useEventsMutation(deleteEvent);
}

export function useAddSeats() {
  return useEventsMutation(({ id, seats }: { id: string; seats: number }) => addSeats(id, seats));
}
