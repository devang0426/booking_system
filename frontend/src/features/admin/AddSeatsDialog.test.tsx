import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { fetchCalls, jsonResponse, stubFetch } from '../../test/api-mock';
import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { AddSeatsDialog } from './AddSeatsDialog';

function renderDialog() {
  const event = makeEvent({ id: 'event-1', name: 'Jazz Night', seatsAvailable: 42 });
  const onOpenChange = vi.fn();
  renderWithProviders(
    <>
      <AddSeatsDialog event={event} open onOpenChange={onOpenChange} />
      <Toaster />
    </>,
    { session: makeSession('admin') },
  );
  return { event, onOpenChange };
}

describe('AddSeatsDialog', () => {
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(['0', '1.5', '-3', '10001', 'ten'])('rejects %s and sends nothing', async (seats) => {
    renderDialog();

    await userEvent.type(screen.getByLabelText('Seats to add'), seats);
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(screen.getByLabelText('Seats to add')).toHaveAccessibleDescription(
      'Enter a whole number from 1 to 10,000.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('adds the seats, shows a toast and closes', async () => {
    const { event, onOpenChange } = renderDialog();
    fetchMock.mockResolvedValue(jsonResponse(200, { event: { ...event, seatsAvailable: 92 } }));

    await userEvent.type(screen.getByLabelText('Seats to add'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    const [[url, init]] = fetchCalls(fetchMock);
    expect(url).toMatch(/\/api\/events\/event-1\/add-seats$/);
    expect(init?.body).toBe('{"seats":50}');
    expect(await screen.findByText('Added 50 seats to Jazz Night')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
