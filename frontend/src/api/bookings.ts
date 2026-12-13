import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, apiFetch } from './client';
import { bookingKeys, eventKeys } from './query-keys';
import type { Booking, MyBooking } from './types';

/** The caller's bookings, newest first, each with its event and whether it can be cancelled. */
export async function listMyBookings(): Promise<MyBooking[]> {
  const { bookings } = await apiFetch<{ bookings: MyBooking[] }>('/api/bookings/me');
  return bookings;
}

export async function cancelBooking(id: string): Promise<Booking> {
  const { booking } = await apiFetch<{ booking: Booking }>(`/api/bookings/${id}/cancel`, {
    method: 'POST',
  });
  return booking;
}

export function useMyBookings() {
  return useQuery({ queryKey: bookingKeys.mine(), queryFn: listMyBookings });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelBooking,
    // Cancelling gives seats back, so the events list changes too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      ]),
    onError: (error) => {
      // A 409 (started, or already cancelled) means our canCancel is out of date.
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      }
    },
  });
}
