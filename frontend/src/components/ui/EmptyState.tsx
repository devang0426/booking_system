import { Ticket } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';

type EmptyStateProps = {
  /** One line, e.g. "No events match these filters". */
  title: string;
  /** One action, e.g. a Clear filters button. */
  action?: ReactNode;
  className?: string;
};

/** A faint ticket outline, one line of text and one action. */
export function EmptyState({ title, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-4 rounded-lg border-2 border-dashed border-line px-6 py-12 text-center',
        className,
      )}
    >
      <Ticket className="h-12 w-12 -rotate-6 text-ink-faint" strokeWidth={1.25} aria-hidden />
      <p className="text-ink-muted">{title}</p>
      {action}
    </div>
  );
}
