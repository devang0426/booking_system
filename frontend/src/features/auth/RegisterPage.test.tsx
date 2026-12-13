import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readSession } from '../../auth/session-storage';
import { makeSession, renderWithProviders } from '../../test/render';
import { RegisterPage } from './RegisterPage';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderRegister() {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<h1>Events home</h1>} />
    </Routes>,
    { route: '/register' },
  );
}

async function fillAndSubmit(name: string, email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Name'), name);
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('asks for at least 8 characters in the password and does not call the API', async () => {
    renderRegister();

    await fillAndSubmit('Asha', 'asha@example.com', 'short');

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Use at least 8 characters',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('creates the account, stores the session and goes to the events page', async () => {
    const session = makeSession('user');
    fetchMock.mockResolvedValue(jsonResponse(201, session));
    renderRegister();

    await fillAndSubmit('Asha', 'asha@example.com', 'a-long-password');

    expect(await screen.findByRole('heading', { name: 'Events home' })).toBeInTheDocument();
    expect(readSession()).toEqual(session);
  });

  it('shows a taken email under the email field', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        error: { code: 'EMAIL_TAKEN', message: 'An account with this email already exists.' },
      }),
    );
    renderRegister();

    await fillAndSubmit('Asha', 'asha@example.com', 'a-long-password');

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(
      'An account with this email already exists.',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it("shows the server's field errors under their fields", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Some fields are invalid.',
          details: [{ field: 'email', message: 'Invalid email address' }],
        },
      }),
    );
    renderRegister();

    await fillAndSubmit('Asha', 'asha@example.c', 'a-long-password');

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(
      'Invalid email address',
    );
  });

  it('shows "Creating account…" on a disabled button while the request runs', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderRegister();

    await fillAndSubmit('Asha', 'asha@example.com', 'a-long-password');

    expect(screen.getByRole('button', { name: 'Creating account…' })).toBeDisabled();
  });
});
