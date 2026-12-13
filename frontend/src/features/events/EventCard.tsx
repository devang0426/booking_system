import { Armchair, Calendar, MapPin } from 'lucide-react';

import type { Event } from '../../api/types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CategoryChip } from '../../components/ui/CategoryChip';
import { Stamp } from '../../components/ui/Stamp';
import { cn } from '../../lib/cn';
import { formatEventDate } from '../../lib/dates';
import { type EventStatus, getEventStatus } from '../../lib/event-status';
import { formatPrice } from '../../lib/money';

type EventCardProps = {
  event: Event;
  /** The page's clock, so every card agrees on what has started. */
  now: Date;
  onBook: (event: Event) => void;
};

function SeatsLeft({ status, seats }: { status: EventStatus; seats: number }) {
  if (status === 'sold-out') {
    return <span className="text-sm text-ink-muted">Sold out</span>;
  }
  if (status === 'few-left') {
    return <Badge tone="warning">Only {seats} left</Badge>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm text-ink-muted">
      <Armchair className="h-4 w-4" aria-hidden />
      <span className="font-mono">{seats} left</span>
    </span>
  );
}

const disabledReasons: Partial<Record<EventStatus, string>> = {
  'sold-out': 'Sold out',
  started: 'Event has started',
};

/** A ticket stub: event details on the body, price, seats and Book on the stub. */
export function EventCard({ event, now, onBook }: EventCardProps) {
  const status = getEventStatus(event, now);
  const disabledReason = disabledReasons[status];

  return (
    <article
      className={cn(
        'ticket-notch relative flex h-full flex-col rounded-lg border border-line bg-paper-raised md:flex-row',
        // How far the perforation sits from the bottom (mobile) or the right (md and up).
        '[--ticket-stub:5.5rem] md:[--ticket-stub:9rem]',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <CategoryChip category={event.category} />
          {(status === 'sold-out' || status === 'started') && (
            <Stamp status={status} className="mt-1 mr-1" />
          )}
        </div>
        <h3 className="font-display text-2xl leading-tight font-bold break-words">{event.name}</h3>
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{event.venue}</span>
        </p>
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden />
          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
        </p>
        <p className="mt-auto pt-1 font-mono text-xs text-ink-faint">{event.code}</p>
      </div>

      <div
        className={cn(
          'flex h-(--ticket-stub) shrink-0 items-center justify-between gap-3 border-t-2 border-dashed border-line px-5',
          'md:h-auto md:w-(--ticket-stub) md:flex-col md:items-stretch md:justify-center md:border-t-0 md:border-l-2 md:px-4 md:py-5',
        )}
      >
        <div className="flex flex-col gap-1 md:items-center">
          <span className="font-mono text-xl font-medium">{formatPrice(event.ticketPrice)}</span>
          <SeatsLeft status={status} seats={event.seatsAvailable} />
        </div>
        <Button
          disabled={Boolean(disabledReason)}
          title={disabledReason}
          onClick={() => onBook(event)}
          className="md:w-full md:px-3"
        >
          {status === 'sold-out' ? 'Sold out' : 'Book'}
        </Button>
      </div>
    </article>
  );
}
