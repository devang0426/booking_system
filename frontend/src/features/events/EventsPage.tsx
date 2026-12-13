import { SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { useEvents } from '../../api/events';
import type { Event } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorPanel } from '../../components/ui/ErrorPanel';
import { Skeleton } from '../../components/ui/Skeleton';
import { fadeUp, spring, stagger } from '../../lib/motion';
import { useNow } from '../../lib/use-now';
import { BookDialog } from './BookDialog';
import { EventCard } from './EventCard';
import { EventFilters } from './EventFilters';
import {
  type EventFilters as Filters,
  filtersFromSearchParams,
  hasFilters,
  toSearchParams,
  toSearchQuery,
} from './filters';

const SKELETON_CARDS = 6;

function countLabel(count: number, filtered: boolean): string {
  if (filtered) {
    return count === 1 ? '1 event matches' : `${count} events match`;
  }
  return count === 1 ? '1 upcoming event' : `${count} upcoming events`;
}

const gridClasses = 'grid gap-5 md:grid-cols-2 xl:grid-cols-3';

/** Upcoming events as ticket cards. The filters live in the URL, so a filtered view can be shared. */
export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => filtersFromSearchParams(searchParams), [searchParams]);
  const filtered = hasFilters(filters);
  const events = useEvents(filtered ? toSearchQuery(filters) : undefined);
  const now = useNow();

  const [selected, setSelected] = useState<Event | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Replace, not push: typing a search shouldn't fill the back button's history.
  const setFilters = (next: Filters) => setSearchParams(toSearchParams(next), { replace: true });
  const clearFilters = () => setFilters({});

  function openBooking(event: Event) {
    setSelected(event);
    setBookingOpen(true);
  }

  // The dialog follows the latest copy of the event, so a refetch updates its seats.
  const bookingEvent = selected && (events.data?.find(({ id }) => id === selected.id) ?? selected);
  const activeFilterCount = Object.keys(filters).length;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Upcoming events
          </h1>
          <p className="text-sm text-ink-muted" aria-live="polite">
            {events.data ? countLabel(events.data.length, filtered) : ' '}
          </p>
        </div>
        <Button variant="secondary" className="md:hidden" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal className="h-5 w-5" aria-hidden />
          Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </Button>
      </header>

      <EventFilters
        filters={filters}
        onChange={setFilters}
        className="hidden rounded-lg bg-paper-sunken p-4 md:block"
      />
      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen} title="Filters">
        <EventFilters filters={filters} onChange={setFilters} />
        <Button className="mt-5 w-full" onClick={() => setFiltersOpen(false)}>
          {events.data ? `Show ${countLabel(events.data.length, filtered)}` : 'Show events'}
        </Button>
      </Dialog>

      {events.isPending && (
        <ul className={gridClasses} aria-label="Loading events">
          {Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-64 rounded-lg md:h-52" />
            </li>
          ))}
        </ul>
      )}

      {events.isError && (
        <ErrorPanel message={events.error.message} onRetry={() => void events.refetch()} />
      )}

      {events.data?.length === 0 &&
        (filtered ? (
          <EmptyState
            title="No events match these filters"
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState title="No upcoming events yet. Check back soon." />
        ))}

      {events.data && events.data.length > 0 && (
        <motion.ul
          className={gridClasses}
          aria-busy={events.isPlaceholderData}
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: stagger } } }}
        >
          <AnimatePresence mode="popLayout">
            {events.data.map((event) => (
              <motion.li
                key={event.id}
                layout
                variants={fadeUp}
                exit="exit"
                transition={spring}
                className="drop-shadow-[0_10px_10px_rgb(26_26_26/0.08)] transition-[translate,filter] duration-150 hover:-translate-y-0.5 hover:drop-shadow-[0_14px_14px_rgb(26_26_26/0.14)]"
              >
                <EventCard event={event} now={now} onBook={openBooking} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      {bookingEvent && (
        <BookDialog
          key={bookingEvent.id}
          event={bookingEvent}
          open={bookingOpen}
          onOpenChange={setBookingOpen}
        />
      )}
    </section>
  );
}
