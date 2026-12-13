import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';

import { useAddSeats } from '../../api/admin';
import type { Event } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';

type AddSeatsDialogProps = {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// The server's rule: a whole number from 1 to 10,000, so a typo can't add millions.
const MAX_SEATS = 10_000;
const SEATS_ERROR = 'Enter a whole number from 1 to 10,000.';

function parseSeats(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) {
    return null;
  }
  const seats = Number(text.trim());
  return seats >= 1 && seats <= MAX_SEATS ? seats : null;
}

export function AddSeatsDialog({ event, open, onOpenChange }: AddSeatsDialogProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const addSeats = useAddSeats();

  function handleSubmit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    const seats = parseSeats(text);
    if (seats === null) {
      setError(SEATS_ERROR);
      return;
    }
    setError(undefined);

    addSeats.mutate(
      { id: event.id, seats },
      {
        onSuccess: () => {
          toast.success(`Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${event.name}`);
          onOpenChange(false);
        },
      },
    );
  }

  function changeOpen(next: boolean) {
    if (!next) {
      setText('');
      setError(undefined);
      addSeats.reset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="Add seats"
      description={`${event.name} has ${event.seatsAvailable} left now.`}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {addSeats.error && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
            {addSeats.error.message}
          </p>
        )}
        <Input
          label="Seats to add"
          inputMode="numeric"
          placeholder="50"
          className="font-mono"
          value={text}
          onChange={(input) => {
            setText(input.target.value);
            if (error) {
              setError(undefined);
            }
            if (addSeats.error) {
              addSeats.reset();
            }
          }}
          error={error}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={addSeats.isPending} loadingText="Adding…">
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
