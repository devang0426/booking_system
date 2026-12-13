import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { makeSession, renderWithProviders } from '../test/render';
import { RequireAdmin } from './RequireAdmin';
import { RequireAuth } from './RequireAuth';

const routes = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route
      path="/"
      element={
        <RequireAuth>
          <p>Events page</p>
        </RequireAuth>
      }
    />
    <Route
      path="/admin/events"
      element={
        <RequireAdmin>
          <p>Admin page</p>
        </RequireAdmin>
      }
    />
  </Routes>
);

describe('RequireAuth', () => {
  it('sends a visitor who is not logged in to /login', () => {
    renderWithProviders(routes, { route: '/' });

    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Events page')).not.toBeInTheDocument();
  });

  it('renders its children for a logged-in user', () => {
    renderWithProviders(routes, { route: '/', session: makeSession('user') });

    expect(screen.getByText('Events page')).toBeInTheDocument();
  });
});

describe('RequireAdmin', () => {
  it('sends a user to /', () => {
    renderWithProviders(routes, { route: '/admin/events', session: makeSession('user') });

    expect(screen.getByText('Events page')).toBeInTheDocument();
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });

  it('renders its children for an admin', () => {
    renderWithProviders(routes, { route: '/admin/events', session: makeSession('admin') });

    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });

  it('sends a visitor who is not logged in to /login', () => {
    renderWithProviders(routes, { route: '/admin/events' });

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});
