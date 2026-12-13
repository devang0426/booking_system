import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { errorResponse, fetchCalls, jsonResponse, stubFetch } from '../../test/api-mock';
import { makeEvent } from '../../test/factories';
import { makeSession, renderWithProviders } from '../../test/render';
import { EventForm } from './EventForm';

function renderForm(event = undefined as ReturnType<typeof makeEvent> | undefined) {
  const onDone = vi.fn();
  renderWithProviders(<EventForm event={event} onDone={onDone} />, {
    session: makeSession('admin'),
  });
  return { onDone };
}

describe('EventForm', () => {
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows field errors for empty fields and sends nothing', async () => {
    renderForm();

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByLabelText('Event code')).toHaveAccessibleDescription('Enter an event code.');
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name.');
    expect(screen.getByLabelText('Venue')).toHaveAccessibleDescription('Enter a venue.');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveAccessibleDescription(
      'Choose a category.',
    );
    expect(screen.getByLabelText('Date and time')).toHaveAccessibleDescription(
      'Choose a date and time.',
    );
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription('Enter a price.');
    expect(screen.getByLabelText('Seats')).toHaveAccessibleDescription(
      'Enter the number of seats.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows errors for a negative price and a past date, and sends nothing', async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '-5');
    fireEvent.change(screen.getByLabelText('Date and time'), {
      target: { value: '2020-01-01T10:00' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription(
      "The price can't be negative.",
    );
    expect(screen.getByLabelText('Date and time')).toHaveAccessibleDescription(
      'The event must start in the future.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prefills the edit form and has no seats field', () => {
    const event = makeEvent({ code: 'JAZZ-01', name: 'Jazz Night', ticketPrice: 149950 });

    renderForm(event);

    expect(screen.getByLabelText('Event code')).toHaveValue('JAZZ-01');
    expect(screen.getByLabelText('Name')).toHaveValue('Jazz Night');
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveValue('1499.50');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Concert');
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
  });

  it('sends the edited event as paise and ISO time, then finishes', async () => {
    const event = makeEvent({ id: 'event-9', startsAt: '2099-01-01T10:00:00.000Z' });
    fetchMock.mockResolvedValue(jsonResponse(200, { event }));
    const { onDone } = renderForm(event);

    await userEvent.clear(screen.getByLabelText('Ticket price (₹)'));
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '750.5');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    const [[url, init]] = fetchCalls(fetchMock);
    expect(url).toMatch(/\/api\/events\/event-9$/);
    expect(init?.method).toBe('PUT');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      ticketPrice: 75050,
      startsAt: '2099-01-01T10:00:00.000Z',
    });
    expect(onDone).toHaveBeenCalled();
  });

  it('shows a 409 EVENT_CODE_TAKEN under the code field', async () => {
    fetchMock.mockResolvedValue(
      errorResponse(409, 'EVENT_CODE_TAKEN', 'Another event already uses this code.'),
    );
    renderForm(makeEvent({ startsAt: '2099-01-01T10:00:00.000Z' }));

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Another event already uses this code.')).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveAccessibleDescription(
      'Another event already uses this code.',
    );
  });

  it("puts the server's field errors under the matching fields", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, 'VALIDATION_FAILED', 'Some fields are invalid.', [
        { field: 'startsAt', message: 'The event must start in the future.' },
      ]),
    );
    renderForm(makeEvent({ startsAt: '2099-01-01T10:00:00.000Z' }));

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('The event must start in the future.')).toBeInTheDocument();
    expect(screen.getByLabelText('Date and time')).toHaveAccessibleDescription(
      'The event must start in the future.',
    );
  });
});
