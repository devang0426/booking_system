import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

import type { Role, Session } from '../api/types';
import { AuthProvider } from '../auth/AuthProvider';
import { writeSession } from '../auth/session-storage';

export function makeSession(role: Role = 'user'): Session {
  return {
    user: {
      id: `${role}-1`,
      name: role === 'admin' ? 'Ada Admin' : 'Asha User',
      email: `${role}@example.com`,
      role,
    },
    token: `${role}-token`,
  };
}

type Options = {
  /** The URL the app starts at. */
  route?: string;
  /** Logged in as this session; logged out when left out. */
  session?: Session;
};

/** Renders with the app's providers, the way App.tsx wires them. */
export function renderWithProviders(ui: ReactElement, { route = '/', session }: Options = {}) {
  if (session) {
    writeSession(session);
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { ...result, queryClient };
}
