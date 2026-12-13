import { Minus, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useBookTickets } from '../../api/events';
import type { Event } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { formatEventDate } from '../../lib/dates';
import { fade } from '../../lib/motion';
import { formatPrice } from '../../lib/money';

type BookDialogProps = {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const stepperButtonClasses =
  'flex h-11 w-11 items-center justify-center rounded-md border border-ink bg-paper-raised hover:not-disabled:bg-paper-sunken disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

function ticketsLabel(tickets: number): string {
  return tickets === 1 ? '1 ticket' : `${tickets} tickets`;
}

/** Choose 1 to seatsAvailable tickets, see the total, and confirm. The server has the last word. */
export function BookDialog({ event, open, onOpenChange }: BookDialogProps) {
  const [chosen, setChosen] = useState(1);
  const book = useBookTickets();

  // A refetch can lower the seats while the dialog is open; never show more than are left.
  const maxTickets = Math.max(event.seatsAvailable, 1);
  const tickets = Math.min(chosen, maxTickets);
  const total = event.ticketPrice * tickets;

  function changeTickets(next: number) {
    setChosen(next);
    book.reset();
  }

  function confirm() {
    book.mutate(
      { eventId: event.id, tickets },
      {
        onSuccess: () => {
          toast.success(`${ticketsLabel(tickets)} booked`);
          onOpenChange(false);
        },
      },
    );
  }

  function changeOpen(next: boolean) {
    if (!next) {
      setChosen(1);
      book.reset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen} title="Book tickets">
      <div className="space-y-5">
        <div className="rounded-lg border border-dashed border-line bg-paper p-4">
          <p className="font-display text-xl leading-tight font-bold">{event.name}</p>
          <p className="text-sm text-ink-muted">
            {formatEventDate(event.startsAt)} · {event.venue}
          </p>
          <p className="mt-1 font-mono text-sm">{formatPrice(event.ticketPrice)} each</p>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Tickets</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Fewer tickets"
              className={stepperButtonClasses}
              disabled={tickets <= 1}
              onClick={() => changeTickets(tickets - 1)}
            >
              <Minus className="h-5 w-5" aria-hidden />
            </button>
            <span
              data-testid="ticket-count"
              aria-live="polite"
              className="w-10 text-center font-mono text-xl font-medium"
            >
              {tickets}
            </span>
            <button
              type="button"
              aria-label="More tickets"
              className={stepperButtonClasses}
              disabled={tickets >= event.seatsAvailable}
              onClick={() => changeTickets(tickets + 1)}
            >
              <Plus className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>

        <p
          data-testid="booking-total"
          className="flex items-baseline justify-between border-t border-line pt-4"
        >
          <span className="font-mono text-sm text-ink-muted">
            {tickets} × {formatPrice(event.ticketPrice)} ={' '}
          </span>
          <motion.span
            key={total}
            className="font-mono text-xl font-medium"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={fade}
          >
            {formatPrice(total)}
          </motion.span>
        </p>

        {book.error && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
            {book.error.message}
          </p>
        )}

        <Button
          className="w-full"
          loading={book.isPending}
          loadingText="Booking…"
          disabled={event.seatsAvailable === 0}
          onClick={confirm}
        >
          Confirm booking
        </Button>
      </div>
    </Dialog>
  );
}
