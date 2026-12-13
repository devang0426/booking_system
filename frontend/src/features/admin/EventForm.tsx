import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';

import { useCreateEvent, useUpdateEvent } from '../../api/admin';
import { ApiError } from '../../api/client';
import { CATEGORIES, type Category, type Event } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { categoryLabels } from '../../lib/categories';
import { type EventFormErrors, validateEventForm } from './eventFormValidation';
import {
  EVENT_FORM_FIELDS,
  emptyEventForm,
  type EventFormValues,
  toEventInput,
  toFormValues,
} from './eventFormValues';

type EventFormProps = {
  /** The event to edit. Leave it out to create one. */
  event?: Event;
  /** Called after a successful save, or on Cancel. */
  onDone: () => void;
};

const categoryOptions = CATEGORIES.map((category) => ({
  value: category,
  label: categoryLabels[category],
}));

// A taken code, or the server's field checks, belong under their fields, like the client's own.
function serverFieldErrors(error: Error | null): EventFormErrors {
  if (!(error instanceof ApiError)) {
    return {};
  }
  if (error.code === 'EVENT_CODE_TAKEN') {
    return { code: error.message };
  }

  const errors: EventFormErrors = {};
  for (const detail of error.details ?? []) {
    const field = EVENT_FORM_FIELDS.find((name) => name === detail.field);
    if (field) {
      errors[field] = detail.message;
    }
  }
  return errors;
}

/** Creates or edits an event. Seats are set on create only; after that, Add seats changes them. */
export function EventForm({ event, onDone }: EventFormProps) {
  const mode = event ? 'edit' : 'create';
  const [values, setValues] = useState<EventFormValues>(() =>
    event ? toFormValues(event) : emptyEventForm,
  );
  const [errors, setErrors] = useState<EventFormErrors>({});
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const request = event ? updateEvent : createEvent;

  const serverErrors = serverFieldErrors(request.error);
  const formError =
    request.error && Object.keys(serverErrors).length === 0 ? request.error.message : undefined;
  const errorFor = (field: keyof EventFormValues) => errors[field] ?? serverErrors[field];

  function change(field: keyof EventFormValues, value: string) {
    setValues({ ...values, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: undefined });
    }
    if (request.error) {
      request.reset();
    }
  }

  function handleSubmit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    const found = validateEventForm(values, mode, new Date());
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    const input = toEventInput(values);
    if (event) {
      updateEvent.mutate(
        { id: event.id, input },
        {
          onSuccess: () => {
            toast.success(`${input.name} updated`);
            onDone();
          },
        },
      );
    } else {
      createEvent.mutate(
        { ...input, seatsAvailable: Number(values.seatsAvailable) },
        {
          onSuccess: () => {
            toast.success(`${input.name} created`);
            onDone();
          },
        },
      );
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Event code"
          hint="3–20 letters, digits or dashes"
          className="font-mono uppercase"
          value={values.code}
          onChange={(input) => change('code', input.target.value)}
          error={errorFor('code')}
        />
        <Select<Category>
          label="Category"
          placeholder="Choose one"
          options={categoryOptions}
          value={values.category || undefined}
          onValueChange={(category) => change('category', category)}
          error={errorFor('category')}
        />
        <Input
          label="Name"
          containerClassName="sm:col-span-2"
          value={values.name}
          onChange={(input) => change('name', input.target.value)}
          error={errorFor('name')}
        />
        <Input
          label="Venue"
          containerClassName="sm:col-span-2"
          value={values.venue}
          onChange={(input) => change('venue', input.target.value)}
          error={errorFor('venue')}
        />
        <Input
          label="Date and time"
          type="datetime-local"
          value={values.startsAt}
          onChange={(input) => change('startsAt', input.target.value)}
          error={errorFor('startsAt')}
        />
        <Input
          label="Ticket price (₹)"
          inputMode="decimal"
          placeholder="499.50"
          className="font-mono"
          value={values.ticketPrice}
          onChange={(input) => change('ticketPrice', input.target.value)}
          error={errorFor('ticketPrice')}
        />
        {mode === 'create' && (
          <Input
            label="Seats"
            inputMode="numeric"
            placeholder="100"
            className="font-mono"
            value={values.seatsAvailable}
            onChange={(input) => change('seatsAvailable', input.target.value)}
            error={errorFor('seatsAvailable')}
          />
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={request.isPending} loadingText="Saving…">
          {mode === 'create' ? 'Create event' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
