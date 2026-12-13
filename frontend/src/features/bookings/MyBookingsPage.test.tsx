import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MyBooking } from '../../api/types';
import { makeMyBooking } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { MyBookingsPage } from './MyBookingsPage';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Answers GET /api/bookings/me with `bookings`, and the cancel POST with `cancelResponse`. */
function mockApi(
  fetchMock: ReturnType<typeof vi.fn>,
  bookings: MyBooking[],
  cancelResponse?: () => Response,
) {
  fetchMock.mockImplementation((_url: string, init?: RequestInit) => {
    if (init?.method === 'POST' && cancelResponse) {
      return Promise.resolve(cancelResponse());
    }
    return Promise.resolve(jsonResponse(200, { bookings }));
  });
}

function renderPage() {
  return renderWithProviders(
    <>
      <MyBookingsPage />
      <Toaster />
    </>,
    { route: '/bookings', session: makeSession() },
  );
}

describe('MyBookingsPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('lists the bookings the server sends', async () => {
    mockApi(fetchMock, [
      makeMyBooking(),
      makeMyBooking({ event: { ...makeMyBooking().event, name: 'Derby Day' } }),
    ]);

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Derby Day' })).toBeInTheDocument();
    expect(screen.getByText('2 bookings')).toBeInTheDocument();
  });

  it('asks first, then cancels, shows a toast and refetches bookings and events', async () => {
    const booking = makeMyBooking({ id: 'booking-1' });
    mockApi(fetchMock, [booking], () =>
      jsonResponse(200, { booking: { ...booking, status: 'cancelled' } }),
    );
    const { queryClient } = renderPage();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = await screen.findByRole('dialog');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }));

    const cancelCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(cancelCall?.[0]).toMatch(/\/api\/bookings\/booking-1\/cancel$/);
    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['bookings'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['events'] });
  });

  it("shows the server's message when cancelling fails", async () => {
    mockApi(fetchMock, [makeMyBooking()], () =>
      jsonResponse(409, {
        error: { code: 'EVENT_STARTED', message: 'This event has already started.' },
      }),
    );
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'This event has already started.',
    );
  });

  it('shows "No bookings yet" with a link to the events page', async () => {
    mockApi(fetchMock, []);

    renderPage();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('shows the error with Try again when loading fails', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(503, { error: { code: 'X', message: 'The server is down.' } }),
    );

    renderPage();

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('The server is down.'));
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
