import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { errorResponse, fetchCalls, stubFetch } from '../../test/api-mock';
import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { DeleteEventDialog } from './DeleteEventDialog';

function renderDialog() {
  const event = makeEvent({ id: 'event-1', name: 'Jazz Night' });
  const onOpenChange = vi.fn();
  renderWithProviders(
    <>
      <DeleteEventDialog event={event} open onOpenChange={onOpenChange} />
      <Toaster />
    </>,
    { session: makeSession('admin') },
  );
  return { onOpenChange };
}

describe('DeleteEventDialog', () => {
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks before deleting, and sends nothing until confirmed', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: 'Delete Jazz Night?' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('deletes on confirm, shows a toast and closes', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const { onOpenChange } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Delete event' }));

    const [[url, init]] = fetchCalls(fetchMock);
    expect(url).toMatch(/\/api\/events\/event-1$/);
    expect(init?.method).toBe('DELETE');
    expect(await screen.findByText('Jazz Night deleted')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows the reason when the server refuses with 409 EVENT_HAS_BOOKINGS', async () => {
    fetchMock.mockResolvedValue(
      errorResponse(
        409,
        'EVENT_HAS_BOOKINGS',
        "This event has confirmed bookings, so it can't be deleted.",
      ),
    );
    const { onOpenChange } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Delete event' }));

    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      "This event has confirmed bookings, so it can't be deleted.",
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
