import { toast } from 'sonner';

import { useDeleteEvent } from '../../api/admin';
import type { Event } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';

type DeleteEventDialogProps = {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Asks before deleting. The server refuses an event with confirmed bookings, and says why. */
export function DeleteEventDialog({ event, open, onOpenChange }: DeleteEventDialogProps) {
  const deleteEvent = useDeleteEvent();

  function confirm() {
    deleteEvent.mutate(event.id, {
      onSuccess: () => {
        toast.success(`${event.name} deleted`);
        onOpenChange(false);
      },
    });
  }

  function changeOpen(next: boolean) {
    if (!next) {
      deleteEvent.reset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title={`Delete ${event.name}?`}
      description="You can't undo this. An event with confirmed bookings can't be deleted."
    >
      {deleteEvent.error && (
        <p role="alert" className="mb-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {deleteEvent.error.message}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => changeOpen(false)}>
          Keep event
        </Button>
        <Button
          variant="danger"
          loading={deleteEvent.isPending}
          loadingText="Deleting…"
          onClick={confirm}
        >
          Delete event
        </Button>
      </div>
    </Dialog>
  );
}
