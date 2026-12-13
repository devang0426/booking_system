import { cn } from '../../lib/cn';

/** Classes shared by text inputs and the select trigger. */
export const fieldClasses = cn(
  'h-11 w-full rounded-md border border-line bg-paper-sunken px-3 text-ink',
  'placeholder:text-ink-faint',
  'focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-invalid:border-danger',
);

/** The id that describes a field: its error when there is one, else its hint. */
export function describedBy(id: string, error?: string, hint?: string): string | undefined {
  if (error) {
    return `${id}-error`;
  }
  return hint ? `${id}-hint` : undefined;
}
