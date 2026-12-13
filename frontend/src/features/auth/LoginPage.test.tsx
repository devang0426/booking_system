import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '../../api/client';
import { RequireAuth } from '../../auth/RequireAuth';
import { readSession } from '../../auth/session-storage';
import { makeSession, renderWithProviders } from '../../test/render';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderLogin(options: Parameters<typeof renderWithProviders>[1] = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<h1>Events home</h1>} />
      <Route path="/admin/events" element={<h1>Manage events</h1>} />
    </Routes>,
    { route: '/login', ...options },
  );
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('shows the field errors for empty fields and does not call the API', async () => {
    renderLogin();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email.');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('logs in, stores the session and goes to the events page', async () => {
    const session = makeSession('user');
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    renderLogin();

    await fillAndSubmit('user@example.com', 'correct-password');

    expect(await screen.findByRole('heading', { name: 'Events home' })).toBeInTheDocument();
    expect(readSession()).toEqual(session);
  });

  it('shows the server message above the form for a wrong email or password', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' },
      }),
    );
    renderLogin();

    await fillAndSubmit('user@example.com', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(readSession()).toBeNull();
  });

  it('shows "Logging in…" on a disabled button while the request runs', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderLogin();

    await fillAndSubmit('user@example.com', 'correct-password');

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled();
  });

  it('sends a logged-in user who opens /login to the events page', () => {
    renderLogin({ session: makeSession('user') });

    expect(screen.getByRole('heading', { name: 'Events home' })).toBeInTheDocument();
  });

  it('says the session expired, once, after the server rejects the saved token', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue.' },
      }),
    );
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <h1>Events home</h1>
            </RequireAuth>
          }
        />
      </Routes>,
      { route: '/', session: makeSession('user') },
    );

    await act(() => apiFetch('/api/events').catch(() => {}));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Your session expired. Log in again.');
    const user = userEvent.setup();
    await user.click(screen.getByRole('link', { name: 'Create an account' }));
    await user.click(screen.getByRole('link', { name: 'Log in' }));
    expect(screen.queryByText('Your session expired. Log in again.')).not.toBeInTheDocument();
  });

  it('signs in with one click as Demo Admin and opens the admin page', async () => {
    const adminSession = makeSession('admin');
    fetchMock.mockResolvedValue(jsonResponse(200, adminSession));
    renderLogin();

    await userEvent.setup().click(screen.getByRole('button', { name: /demo admin/i }));

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
    expect(readSession()).toEqual(adminSession);
  });

  it('signs in with one click as Demo User and opens the events page', async () => {
    const userSession = makeSession('user');
    fetchMock.mockResolvedValue(jsonResponse(200, userSession));
    renderLogin();

    await userEvent.setup().click(screen.getByRole('button', { name: /demo user/i }));

    expect(await screen.findByRole('heading', { name: 'Events home' })).toBeInTheDocument();
    expect(readSession()).toEqual(userSession);
  });

  it('shows the server error if one-click demo sign-in fails', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, {
        error: { code: 'DEMO_ACCOUNT_NOT_FOUND', message: 'Demo account is not seeded yet.' },
      }),
    );
    renderLogin();

    await userEvent.setup().click(screen.getByRole('button', { name: /demo admin/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Demo account is not seeded yet.');
    expect(readSession()).toBeNull();
  });
});
