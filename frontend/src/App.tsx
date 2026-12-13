import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router';

import { queryClient } from './api/query-client';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAdmin } from './auth/RequireAdmin';
import { RequireAuth } from './auth/RequireAuth';
import { AppShell } from './components/layout/AppShell';
import { Toaster } from './components/ui/Toaster';
import { NotFoundPage } from './features/not-found/NotFoundPage';
import { PlaceholderPage } from './features/placeholder/PlaceholderPage';
import { PublicPlaceholderPage } from './features/placeholder/PublicPlaceholderPage';

export function App() {
  return (
    // With the OS "reduce motion" setting on, Motion drops movement and keeps fades.
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
            <Toaster />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
}

/** Every page and who may see it. Exported so tests can start at any route. */
export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicPlaceholderPage title="Log in" note="The login form comes in feature 10." />
        }
      />
      <Route
        path="/register"
        element={
          <PublicPlaceholderPage
            title="Create an account"
            note="The register form comes in feature 10."
          />
        }
      />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route
          index
          element={
            <PlaceholderPage
              title="Upcoming events"
              note="The events dashboard comes in feature 11."
            />
          }
        />
        <Route
          path="bookings"
          element={<PlaceholderPage title="My bookings" note="Your bookings come in feature 12." />}
        />
        <Route
          path="admin/events"
          element={
            <RequireAdmin>
              <PlaceholderPage title="Manage events" note="The admin screens come in feature 13." />
            </RequireAdmin>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
