import { AlertTriangle } from 'lucide-react';

import { cn } from '../../lib/cn';
import { Button } from './Button';

type ErrorPanelProps = {
  message: string;
  onRetry?: () => void;
  className?: string;
};

/** Says what went wrong, with a Try again button. */
export function ErrorPanel({ message, onRetry, className }: ErrorPanelProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-4 rounded-lg border border-danger/30 bg-danger-soft p-5 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <p className="flex items-start gap-2 text-ink">
        <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-danger" aria-hidden />
        {message}
      </p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
