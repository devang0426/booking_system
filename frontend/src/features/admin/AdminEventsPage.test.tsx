import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { jsonResponse, stubFetch } from '../../test/api-mock';
import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { AdminEventsPage } from './AdminEventsPage';

describe('AdminEventsPage', () => {
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = stubFetch();
    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(200, { events: [makeEvent({ name: 'Jazz Night' })] })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists each event with Edit, Add seats and Delete', async () => {
    renderWithProviders(<AdminEventsPage />, { session: makeSession('admin') });

    const row = (await screen.findByText('Jazz Night')).closest('li, tr') as HTMLElement;
    expect(within(row).getByRole('button', { name: 'Edit Jazz Night' })).toBeInTheDocument();
    expect(
      within(row).getByRole('button', { name: 'Add seats to Jazz Night' }),
    ).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Delete Jazz Night' })).toBeInTheDocument();
  });

  it('opens the empty event form from New event', async () => {
    renderWithProviders(<AdminEventsPage />, { session: makeSession('admin') });

    await userEvent.click(screen.getByRole('button', { name: 'New event' }));

    const dialog = await screen.findByRole('dialog', { name: 'New event' });
    expect(within(dialog).getByLabelText('Event code')).toHaveValue('');
    expect(within(dialog).getByLabelText('Seats')).toBeInTheDocument();
  });

  it('opens the edit form prefilled for that event', async () => {
    renderWithProviders(<AdminEventsPage />, { session: makeSession('admin') });

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Jazz Night' }));

    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Jazz Night');
  });

  it('shows summary stats and filters events by search text', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        jsonResponse(200, {
          events: [
            makeEvent({ id: '1', code: 'JAZZ-01', name: 'Jazz Night', seatsAvailable: 50 }),
            makeEvent({ id: '2', code: 'ROCK-01', name: 'Indie Rock', seatsAvailable: 0 }),
          ],
        }),
      ),
    );
    renderWithProviders(<AdminEventsPage />, { session: makeSession('admin') });

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Indie Rock')).toBeInTheDocument();
    expect(screen.getByLabelText('Summary')).toHaveTextContent('50');

    await userEvent.type(screen.getByLabelText('Filter events'), 'rock');

    expect(screen.queryByText('Jazz Night')).not.toBeInTheDocument();
    expect(screen.getByText('Indie Rock')).toBeInTheDocument();
  });
});
