import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Event } from '../../api/types';
import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { EventsPage } from './EventsPage';

function eventsResponse(events: Event[]): Response {
  return new Response(JSON.stringify({ events }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requestedUrls(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url));
}

describe('EventsPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('lists upcoming events when no filter is set', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(eventsResponse([makeEvent({ name: 'Jazz Night' })])),
    );

    renderWithProviders(<EventsPage />, { route: '/', session: makeSession() });

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('1 upcoming event')).toBeInTheDocument();
    expect(requestedUrls(fetchMock)).toEqual([expect.stringMatching(/\/api\/events$/)]);
  });

  it("calls the search with category 'sports' for ?category=sports", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(eventsResponse([])));

    renderWithProviders(<EventsPage />, { route: '/?category=sports', session: makeSession() });

    await waitFor(() =>
      expect(requestedUrls(fetchMock)).toEqual([
        expect.stringMatching(/\/api\/events\/search\?category=sports$/),
      ]),
    );
  });

  it('shows "No events match these filters" with Clear filters, which clears them', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(eventsResponse([])));
    renderWithProviders(<EventsPage />, { route: '/?category=sports', session: makeSession() });

    expect(await screen.findByText('No events match these filters')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(requestedUrls(fetchMock).at(-1)).toMatch(/\/api\/events$/));
  });

  it('searches by name a moment after typing stops', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(eventsResponse([])));
    renderWithProviders(<EventsPage />, { route: '/', session: makeSession() });

    await userEvent.type(screen.getByLabelText('Search events'), 'jazz');

    await waitFor(() =>
      expect(requestedUrls(fetchMock).at(-1)).toMatch(/\/api\/events\/search\?name=jazz$/),
    );
    expect(requestedUrls(fetchMock).some((url) => /name=(j|ja|jaz)$/.test(url))).toBe(false);
  });

  it('shows the error with Try again when loading fails', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ error: { code: 'X', message: 'The server is down.' } }), {
          status: 503,
        }),
      ),
    );

    renderWithProviders(<EventsPage />, { route: '/', session: makeSession() });

    expect(await screen.findByRole('alert')).toHaveTextContent('The server is down.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
