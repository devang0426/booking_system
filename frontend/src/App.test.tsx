import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App, AppRoutes } from './App';
import { makeSession, renderWithProviders } from './test/render';

describe('App', () => {
  beforeEach(() => {
    // The events page loads events; an empty list is enough here.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ events: [] })))),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends a visitor who is not logged in to the login page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it.each([
    ['/login', 'Log in'],
    ['/register', 'Create an account'],
  ])('shows the %s form to a visitor', (route, heading) => {
    renderWithProviders(<AppRoutes />, { route });

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('shows the nav and the events page to a logged-in user', () => {
    renderWithProviders(<AppRoutes />, { route: '/', session: makeSession('user') });

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });

  it('sends a user who opens the admin page to the events page', () => {
    renderWithProviders(<AppRoutes />, { route: '/admin/events', session: makeSession('user') });

    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });

  it('shows the admin page to an admin', () => {
    renderWithProviders(<AppRoutes />, { route: '/admin/events', session: makeSession('admin') });

    expect(screen.getByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('redirects /admin to /admin/events', () => {
    renderWithProviders(<AppRoutes />, { route: '/admin', session: makeSession('admin') });

    expect(screen.getByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('shows a not found page for an unknown address', () => {
    renderWithProviders(<AppRoutes />, { route: '/nowhere', session: makeSession('user') });

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
