import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { BookDialog } from './BookDialog';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderDialog(seatsAvailable = 5) {
  const event = makeEvent({ id: 'event-1', ticketPrice: 50000, seatsAvailable });
  const onOpenChange = vi.fn();
  const rendered = renderWithProviders(
    <>
      <BookDialog event={event} open onOpenChange={onOpenChange} />
      <Toaster />
    </>,
    { session: makeSession('user') },
  );

  return { ...rendered, onOpenChange };
}

describe('BookDialog', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('starts the stepper at 1, with minus disabled', () => {
    renderDialog();

    expect(screen.getByTestId('ticket-count')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Fewer tickets' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'More tickets' })).toBeEnabled();
  });

  it('disables plus at the seats available', async () => {
    renderDialog(3);

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));

    expect(screen.getByTestId('ticket-count')).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: 'More tickets' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fewer tickets' })).toBeEnabled();
  });

  it('updates the total as the count changes: 3 × ₹500 = ₹1,500', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));

    expect(screen.getByTestId('booking-total')).toHaveTextContent('3 × ₹500 = ₹1,500');
  });

  it('books, shows a toast, closes and refetches events and bookings', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { booking: { id: 'booking-1', tickets: 2 } }));
    const { onOpenChange, queryClient } = renderDialog();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/events\/event-1\/book$/);
    expect(init.body).toBe('{"tickets":2}');
    expect(await screen.findByText('2 tickets booked')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['events'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['bookings'] });
  });

  it("shows the server's message and stays open on 409 NOT_ENOUGH_SEATS", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 1 seat left. Choose 1 or fewer.' },
      }),
    );
    const { onOpenChange } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only 1 seat left. Choose 1 or fewer.',
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
