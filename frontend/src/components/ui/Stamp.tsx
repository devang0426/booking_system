import { cn } from '../../lib/cn';

export type StampStatus = 'sold-out' | 'started' | 'cancelled' | 'confirmed';

const stamps: Record<StampStatus, { label: string; className: string }> = {
  'sold-out': { label: 'Sold out', className: 'border-danger text-danger' },
  started: { label: 'Started', className: 'border-ink-muted text-ink-muted' },
  cancelled: { label: 'Cancelled', className: 'border-danger text-danger' },
  confirmed: { label: 'Confirmed', className: 'border-success text-success' },
};

type StampProps = {
  status: StampStatus;
  className?: string;
};

/** A rubber-stamp status label, set a little crooked. */
export function Stamp({ status, className }: StampProps) {
  const stamp = stamps[status];

  return (
    <span
      data-testid="stamp"
      className={cn(
        'inline-block -rotate-6 rounded-sm border-2 px-2 py-0.5 font-display text-sm font-extrabold uppercase tracking-widest opacity-85',
        stamp.className,
        className,
      )}
    >
      {stamp.label}
    </span>
  );
}
