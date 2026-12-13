import { Armchair, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useEvents } from '../../api/events';
import { CATEGORIES, type Category, type Event } from '../../api/types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CategoryChip } from '../../components/ui/CategoryChip';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorPanel } from '../../components/ui/ErrorPanel';
import { Input } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Skeleton';
import { categoryLabels } from '../../lib/categories';
import { cn } from '../../lib/cn';
import { formatEventDate } from '../../lib/dates';
import { formatPrice } from '../../lib/money';
import { MD_UP, useMediaQuery } from '../../lib/use-media-query';
import { AddSeatsDialog } from './AddSeatsDialog';
import { DeleteEventDialog } from './DeleteEventDialog';
import { EventForm } from './EventForm';

type AdminAction = { kind: 'create' } | { kind: 'edit' | 'add-seats' | 'delete'; event: Event };

type EventActionsProps = {
  event: Event;
  onAction: (action: AdminAction) => void;
};

const iconButtonClasses = 'h-9 px-2.5';
const chipClasses = cn(
  'h-9 rounded-md border px-3 text-sm font-semibold transition-colors',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
  'border-line bg-paper-raised text-ink-muted hover:text-ink',
  'aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper-raised',
);

function AdminSummary({ events }: { events: Event[] }) {
  const totalSeats = events.reduce((sum, event) => sum + event.seatsAvailable, 0);
  const lowStock = events.filter(
    (event) => event.seatsAvailable > 0 && event.seatsAvailable <= 10,
  ).length;
  const soldOut = events.filter((event) => event.seatsAvailable === 0).length;

  const stats = [
    { label: 'Upcoming events', value: events.length.toLocaleString('en-IN') },
    { label: 'Seats available', value: totalSeats.toLocaleString('en-IN') },
    {
      label: 'Low stock (≤ 10)',
      value: lowStock.toLocaleString('en-IN'),
      tone: lowStock > 0 ? 'text-warning' : '',
    },
    {
      label: 'Sold out',
      value: soldOut.toLocaleString('en-IN'),
      tone: soldOut > 0 ? 'text-danger' : '',
    },
  ];

  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-line bg-paper-raised p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
            {stat.label}
          </p>
          <p className={cn('mt-1 font-mono text-2xl font-medium', stat.tone)}>{stat.value}</p>
        </div>
      ))}
    </section>
  );
}

function SeatStatus({ seats }: { seats: number }) {
  if (seats === 0) {
    return <Badge tone="danger">Sold out</Badge>;
  }
  if (seats <= 10) {
    return <Badge tone="warning">Only {seats} left</Badge>;
  }
  return <span className="font-mono">{seats.toLocaleString('en-IN')}</span>;
}

function EventActions({ event, onAction }: EventActionsProps) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        className={iconButtonClasses}
        aria-label={`Edit ${event.name}`}
        title="Edit"
        onClick={() => onAction({ kind: 'edit', event })}
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </Button>
      <Button
        variant="ghost"
        className={iconButtonClasses}
        aria-label={`Add seats to ${event.name}`}
        title="Add seats"
        onClick={() => onAction({ kind: 'add-seats', event })}
      >
        <Armchair className="h-4 w-4" aria-hidden />
      </Button>
      <Button
        variant="ghost"
        className={`${iconButtonClasses} text-danger`}
        aria-label={`Delete ${event.name}`}
        title="Delete"
        onClick={() => onAction({ kind: 'delete', event })}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </Button>
    </div>
  );
}

function EventsTable({
  events,
  onAction,
}: {
  events: Event[];
  onAction: EventActionsProps['onAction'];
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-paper-raised">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-paper-sunken">
          <tr className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">When</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3 text-right">Price</th>
            <th className="px-4 py-3 text-right">Seats</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr
              key={event.id}
              className="border-b border-line last:border-b-0 even:bg-paper-sunken/60"
            >
              <td className="px-4 py-3">
                <p className="font-semibold">{event.name}</p>
                <p className="text-ink-muted">
                  <span className="font-mono text-xs">{event.code}</span> · {event.venue}
                </p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-ink-muted">
                {formatEventDate(event.startsAt)}
              </td>
              <td className="px-4 py-3">
                <CategoryChip category={event.category} />
              </td>
              <td className="px-4 py-3 text-right font-mono">{formatPrice(event.ticketPrice)}</td>
              <td className="px-4 py-3 text-right">
                <SeatStatus seats={event.seatsAvailable} />
              </td>
              <td className="px-4 py-3">
                <EventActions event={event} onAction={onAction} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventCards({
  events,
  onAction,
}: {
  events: Event[];
  onAction: EventActionsProps['onAction'];
}) {
  return (
    <ul className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="space-y-2 rounded-lg border border-line bg-paper-raised p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-xl leading-tight font-bold">{event.name}</p>
              <p className="font-mono text-xs text-ink-faint">{event.code}</p>
            </div>
            <CategoryChip category={event.category} />
          </div>
          <p className="text-sm text-ink-muted">
            {formatEventDate(event.startsAt)} · {event.venue}
          </p>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm">{formatPrice(event.ticketPrice)}</span>
              <span className="text-ink-faint">·</span>
              <SeatStatus seats={event.seatsAvailable} />
            </div>
            <EventActions event={event} onAction={onAction} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Every upcoming event for admins: a table from md: up, cards below. Each action opens a dialog. */
export function AdminEventsPage() {
  const events = useEvents();
  const isDesktop = useMediaQuery(MD_UP);
  const [action, setAction] = useState<AdminAction | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | undefined>();

  function startAction(next: AdminAction) {
    setAction(next);
    setDialogOpen(true);
  }

  const filteredEvents = useMemo(() => {
    const list = events.data ?? [];
    const needle = query.trim().toLowerCase();
    return list.filter((event) => {
      if (category && event.category !== category) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        event.name.toLowerCase().includes(needle) ||
        event.code.toLowerCase().includes(needle) ||
        event.venue.toLowerCase().includes(needle)
      );
    });
  }, [events.data, query, category]);

  const hasFilter = Boolean(query.trim()) || category !== undefined;
  const clearFilters = () => {
    setQuery('');
    setCategory(undefined);
  };

  // Dialogs show the latest copy of their event, e.g. the seat count after a refetch.
  const actionEvent =
    action && action.kind !== 'create'
      ? (events.data?.find(({ id }) => id === action.event.id) ?? action.event)
      : undefined;
  const closeDialog = () => setDialogOpen(false);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Manage events
          </h1>
          <p className="text-sm text-ink-muted">
            {events.data ? `${events.data.length} upcoming` : ' '}
          </p>
        </div>
        <Button onClick={() => startAction({ kind: 'create' })}>
          <Plus className="h-5 w-5" aria-hidden />
          New event
        </Button>
      </header>

      {events.isPending && <Skeleton className="h-64 rounded-lg" />}

      {events.isError && (
        <ErrorPanel message={events.error.message} onRetry={() => void events.refetch()} />
      )}

      {events.data?.length === 0 && (
        <EmptyState
          title="No upcoming events. Add the first one."
          action={
            <Button variant="secondary" onClick={() => startAction({ kind: 'create' })}>
              New event
            </Button>
          }
        />
      )}

      {events.data && events.data.length > 0 && (
        <>
          <AdminSummary events={events.data} />

          <div className="flex flex-col gap-3 rounded-lg bg-paper-sunken p-4 md:flex-row md:items-end md:justify-between">
            <Input
              label="Filter events"
              type="search"
              placeholder="Search name, code or venue"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="bg-paper-raised"
              containerClassName="md:w-72"
            />
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={chipClasses}
                  aria-pressed={category === undefined}
                  onClick={() => setCategory(undefined)}
                >
                  All
                </button>
                {CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={chipClasses}
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                  >
                    {categoryLabels[item]}
                  </button>
                ))}
              </div>
              {hasFilter && (
                <Button variant="ghost" className="h-9 px-3" onClick={clearFilters}>
                  <X className="h-4 w-4" aria-hidden />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <EmptyState
              title="No events match that search."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear search
                </Button>
              }
            />
          ) : isDesktop ? (
            <EventsTable events={filteredEvents} onAction={startAction} />
          ) : (
            <EventCards events={filteredEvents} onAction={startAction} />
          )}
        </>
      )}

      {action?.kind === 'create' && (
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="New event"
          className="md:max-w-xl"
        >
          <EventForm onDone={closeDialog} />
        </Dialog>
      )}
      {action?.kind === 'edit' && actionEvent && (
        <Dialog
          key={actionEvent.id}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Edit event"
          className="md:max-w-xl"
        >
          <EventForm event={actionEvent} onDone={closeDialog} />
        </Dialog>
      )}
      {action?.kind === 'add-seats' && actionEvent && (
        <AddSeatsDialog
          key={actionEvent.id}
          event={actionEvent}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
      {action?.kind === 'delete' && actionEvent && (
        <DeleteEventDialog
          key={actionEvent.id}
          event={actionEvent}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </section>
  );
}
