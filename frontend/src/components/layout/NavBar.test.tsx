import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { readSession } from '../../auth/session-storage';
import { makeSession, renderWithProviders } from '../../test/render';
import { NavBar } from './NavBar';

describe('NavBar', () => {
  it('shows the wordmark, the user links and the name, but no Admin link, for a user', () => {
    renderWithProviders(<NavBar />, { session: makeSession('user') });

    expect(screen.getByRole('link', { name: /admit one/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.getByText('Asha User')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows the Admin link for an admin', () => {
    renderWithProviders(<NavBar />, { session: makeSession('admin') });

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin/events');
  });

  it('logs out when Log out is pressed', async () => {
    renderWithProviders(<NavBar />, { session: makeSession('user') });

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(readSession()).toBeNull();
  });
});
