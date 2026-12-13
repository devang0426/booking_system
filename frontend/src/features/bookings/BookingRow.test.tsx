import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeMyBooking } from '../../test/factories';
import { BookingRow } from './BookingRow';

describe('BookingRow', () => {
  it('shows the event, tickets and total', () => {
    render(
      <BookingRow
        booking={makeMyBooking({ tickets: 3, totalPrice: 150000 })}
        onCancel={() => {}}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('3 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByTestId('stamp')).toHaveTextContent('Confirmed');
  });

  it('shows Cancel when the server says canCancel', async () => {
    const booking = makeMyBooking({ canCancel: true });
    const onCancel = vi.fn();
    render(<BookingRow booking={booking} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));

    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('shows no Cancel when canCancel is false', () => {
    render(<BookingRow booking={makeMyBooking({ canCancel: false })} onCancel={() => {}} />);

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('shows the CANCELLED stamp on a cancelled booking', () => {
    const booking = makeMyBooking({
      status: 'cancelled',
      canCancel: false,
      cancelledAt: '2026-12-14T10:00:00Z',
    });

    render(<BookingRow booking={booking} onCancel={() => {}} />);

    expect(screen.getByTestId('stamp')).toHaveTextContent('Cancelled');
  });
});
