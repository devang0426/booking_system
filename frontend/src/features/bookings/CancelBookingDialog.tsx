import { toast } from 'sonner';

import { useCancelBooking } from '../../api/bookings';
import type { MyBooking } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { formatEventDate } from '../../lib/dates';

type CancelBookingDialogProps = {
  booking: MyBooking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Asks before cancelling. The server decides; its refusal is shown here. */
export function CancelBookingDialog({ booking, open, onOpenChange }: CancelBookingDialogProps) {
  const cancel = useCancelBooking();
  const tickets = booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`;

  function confirm() {
    cancel.mutate(booking.id, {
      onSuccess: () => {
        toast.success('Booking cancelled');
        onOpenChange(false);
      },
    });
  }

  function changeOpen(next: boolean) {
    if (!next) {
      cancel.reset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="Cancel this booking?"
      description={`${tickets} for ${booking.event.name}, ${formatEventDate(booking.event.startsAt)}. The seats go back on sale, and you can't undo this.`}
    >
      {cancel.error && (
        <p role="alert" className="mb-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {cancel.error.message}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => changeOpen(false)}>
          Keep booking
        </Button>
        <Button
          variant="danger"
          loading={cancel.isPending}
          loadingText="Cancelling…"
          onClick={confirm}
        >
          Yes, cancel
        </Button>
      </div>
    </Dialog>
  );
}
