import { Ticket } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { useAuth } from '../../auth/useAuth';
import { spring } from '../../lib/motion';

type RedirectState = { from?: { pathname?: string } } | null;

// RequireAuth remembers the page someone tried to open, so they land back on it.
function afterLoginPath(state: unknown, fallback = '/'): string {
  const from = (state as RedirectState)?.from?.pathname;
  return from && from !== '/login' && from !== '/register' ? from : fallback;
}

/** The two-column auth page. Logged-in visitors (including just now) go on to the app. */
export function AuthLayout({
  children,
  defaultRedirect = '/',
}: {
  children: ReactNode;
  defaultRedirect?: string;
}) {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    return <Navigate to={afterLoginPath(location.state, defaultRedirect)} replace />;
  }

  return (
    <main className="min-h-dvh bg-paper">
      <div className="mx-auto grid min-h-dvh max-w-6xl content-center gap-10 px-4 py-10 md:grid-cols-2 md:items-center md:gap-16 md:px-8">
        <section className="order-2 space-y-8 md:order-1">
          <p className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-wide uppercase">
            <Ticket className="h-5 w-5 -rotate-12 text-coral-ink" aria-hidden />
            Admit One
          </p>
          <p className="font-display text-4xl leading-none font-extrabold tracking-tight md:text-6xl">
            Your next night out starts here.
          </p>
          <DecorativeTicket />
        </section>

        <section className="order-1 rounded-lg border border-line bg-paper-raised p-6 md:order-2 md:p-8">
          {children}
        </section>
      </div>
    </main>
  );
}

// Drifts in once on load (ui-context.md → Motion). Purely decorative.
function DecorativeTicket() {
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, y: 24, rotate: -10 }}
      animate={{ opacity: 1, y: 0, rotate: -4 }}
      transition={spring}
      className="ticket-notch flex max-w-sm flex-col bg-coral text-ink [--ticket-stub:4.5rem] md:flex-row md:[--ticket-stub:7rem]"
    >
      <div className="flex-1 space-y-2 p-6">
        <p className="font-mono text-xs tracking-widest uppercase">Admission · Row A</p>
        <p className="font-display text-3xl font-extrabold tracking-wide uppercase">Admit One</p>
      </div>
      <div className="flex items-center justify-center border-t-2 border-dashed border-ink/40 p-4 md:w-28 md:border-t-0 md:border-l-2">
        <p className="font-mono text-sm">No. 0001</p>
      </div>
    </motion.div>
  );
}
