import type { ReactNode } from 'react';
import { Navigate } from 'react-router';

import { RequireAuth } from './RequireAuth';
import { useAuth } from './useAuth';

/** Renders its children only for admins. A user goes to the events page instead. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AdminOnly>{children}</AdminOnly>
    </RequireAuth>
  );
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
