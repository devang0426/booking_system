import { Link } from 'react-router';

import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4">
      <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
        Page not found
      </h1>
      <EmptyState
        title="There's no page at this address."
        action={
          <Button asChild variant="secondary">
            <Link to="/">Go to events</Link>
          </Button>
        }
      />
    </main>
  );
}
