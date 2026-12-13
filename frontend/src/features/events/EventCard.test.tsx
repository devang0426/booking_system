import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeEvent } from '../../test/factories';
import { EventCard } from './EventCard';

const now = new Date('2026-12-20T12:00:00Z');

describe('EventCard', () => {
  it('shows the event details, price and seats left', () => {
    const event = makeEvent({ name: 'Jazz Night', venue: 'Blue Frog', ticketPrice: 149900 });

    render(<EventCard event={event} now={now} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('Blue Frog')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('42 left')).toBeInTheDocument();
  });

  it('shows SOLD OUT and disables Book at 0 seats', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={() => {}} />);

    expect(screen.getByTestId('stamp')).toHaveTextContent('Sold out');
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('shows STARTED and disables Book for a started event', () => {
    const event = makeEvent({ startsAt: '2026-12-20T11:00:00Z' });

    render(<EventCard event={event} now={now} onBook={() => {}} />);

    expect(screen.getByTestId('stamp')).toHaveTextContent('Started');
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
  });

  it('shows "Only 8 left" at 8 seats', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 8 })} now={now} onBook={() => {}} />);

    expect(screen.getByText('Only 8 left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is pressed', async () => {
    const event = makeEvent();
    const onBook = vi.fn();
    render(<EventCard event={event} now={now} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalledWith(event);
  });
});
