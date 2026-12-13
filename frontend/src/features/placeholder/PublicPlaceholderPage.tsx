import { Ticket } from 'lucide-react';

import { PlaceholderPage } from './PlaceholderPage';

type PublicPlaceholderPageProps = {
  title: string;
  note: string;
};

/** A logged-out page holder, with the wordmark in place of the nav bar. */
export function PublicPlaceholderPage({ title, note }: PublicPlaceholderPageProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-4">
      <p className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-wide uppercase">
        <Ticket className="h-5 w-5 -rotate-12 text-coral-ink" aria-hidden />
        Admit One
      </p>
      <PlaceholderPage title={title} note={note} />
    </main>
  );
}
