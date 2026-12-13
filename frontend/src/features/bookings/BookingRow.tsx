import { Calendar, MapPin } from 'lucide-react';
import { useState } from 'react';

import type { MyBooking } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Stamp } from '../../components/ui/Stamp';
import { cn } from '../../lib/cn';
import { formatEventDate } from '../../lib/dates';
import { formatPrice } from '../../lib/money';

type BookingRowProps = {
  booking: MyBooking;
  onCancel: (booking: MyBooking) => void;
};

function ticketsLabel(tickets: number): string {
  return tickets === 1 ? '1 ticket' : `${tickets} tickets`;
}

/** A horizontal ticket stub for one booking. Cancel shows only when the server says canCancel. */
export function BookingRow({ booking, onCancel }: BookingRowProps) {
  // Land the CANCELLED stamp only when this row flips to cancelled, not when it loads that way.
  const [shownStatus, setShownStatus] = useState(booking.status);
  const [justCancelled, setJustCancelled] = useState(false);
  if (booking.status !== shownStatus) {
    setShownStatus(booking.status);
    setJustCancelled(booking.status === 'cancelled');
  }

  const { event } = booking;
  const cancelled = booking.status === 'cancelled';

  return (
    <article
      className={cn(
        'ticket-notch flex flex-col rounded-lg border border-line bg-paper-raised md:flex-row',
        '[--ticket-stub:5.5rem] md:[--ticket-stub:11rem]',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className={cn('min-w-0 space-y-1.5', cancelled && 'text-ink-muted')}>
          <h2 className="font-display text-2xl leading-tight font-bold break-words">
            {event.name}
          </h2>
          <p className="flex items-center gap-1.5 text-sm text-ink-muted">
            <Calendar className="h-4 w-4 shrink-0" aria-hidden />
            <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-ink-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="font-mono text-xs text-ink-faint">{event.code}</p>
        </div>

        <dl className="grid shrink-0 grid-cols-3 gap-4 text-sm sm:grid-cols-1 sm:gap-1.5 sm:text-right">
          <div>
            <dt className="sr-only">Tickets</dt>
            <dd className="font-medium">{ticketsLabel(booking.tickets)}</dd>
          </div>
          <div>
            <dt className="sr-only">Total</dt>
            <dd className="font-mono text-xl font-medium">{formatPrice(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="sr-only">Booked</dt>
            <dd className="text-ink-muted">
              Booked <time dateTime={booking.bookedAt}>{formatEventDate(booking.bookedAt)}</time>
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={cn(
          'flex h-(--ticket-stub) shrink-0 items-center justify-between gap-3 border-t-2 border-dashed border-line px-5',
          'md:h-auto md:w-(--ticket-stub) md:flex-col md:justify-center md:border-t-0 md:border-l-2 md:py-5',
        )}
      >
        <Stamp status={booking.status} land={justCancelled} />
        {booking.canCancel && (
          <Button variant="danger" className="px-4" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        )}
      </div>
    </article>
  );
}
