import { useState } from 'react';
import { Link } from 'react-router';

import { useMyBookings } from '../../api/bookings';
import type { MyBooking } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorPanel } from '../../components/ui/ErrorPanel';
import { Skeleton } from '../../components/ui/Skeleton';
import { BookingRow } from './BookingRow';
import { CancelBookingDialog } from './CancelBookingDialog';

const SKELETON_ROWS = 3;

function bookingsLabel(count: number): string {
  return count === 1 ? '1 booking' : `${count} bookings`;
}

/** Every booking the user made, newest first, with Cancel where the server allows it. */
export function MyBookingsPage() {
  const bookings = useMyBookings();
  const [selected, setSelected] = useState<MyBooking | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  function askToCancel(booking: MyBooking) {
    setSelected(booking);
    setCancelOpen(true);
  }

  // The dialog shows the latest copy of the booking, as the list refetches.
  const cancelling = selected && (bookings.data?.find(({ id }) => id === selected.id) ?? selected);
  const count = bookings.data?.length;

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
          My bookings
        </h1>
        <p className="text-sm text-ink-muted">{count === undefined ? ' ' : bookingsLabel(count)}</p>
      </header>

      {bookings.isPending && (
        <ul className="space-y-4" aria-label="Loading bookings">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-44 rounded-lg md:h-36" />
            </li>
          ))}
        </ul>
      )}

      {bookings.isError && (
        <ErrorPanel message={bookings.error.message} onRetry={() => void bookings.refetch()} />
      )}

      {count === 0 && (
        <EmptyState
          title="No bookings yet"
          action={
            <Button asChild variant="secondary">
              <Link to="/">Browse events</Link>
            </Button>
          }
        />
      )}

      {bookings.data && bookings.data.length > 0 && (
        <ul className="space-y-4">
          {bookings.data.map((booking) => (
            <li key={booking.id} className="drop-shadow-[0_10px_10px_rgb(26_26_26/0.08)]">
              <BookingRow booking={booking} onCancel={askToCancel} />
            </li>
          ))}
        </ul>
      )}

      {cancelling && (
        <CancelBookingDialog
          key={cancelling.id}
          booking={cancelling}
          open={cancelOpen}
          onOpenChange={setCancelOpen}
        />
      )}
    </section>
  );
}
