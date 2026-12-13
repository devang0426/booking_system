import { motion } from 'motion/react';

import { cn } from '../../lib/cn';
import { spring } from '../../lib/motion';

export type StampStatus = 'sold-out' | 'started' | 'cancelled' | 'confirmed';

const stamps: Record<StampStatus, { label: string; className: string }> = {
  'sold-out': { label: 'Sold out', className: 'border-danger text-danger' },
  started: { label: 'Started', className: 'border-ink-muted text-ink-muted' },
  cancelled: { label: 'Cancelled', className: 'border-danger text-danger' },
  confirmed: { label: 'Confirmed', className: 'border-success text-success' },
};

const STAMP_OPACITY = 0.85;

type StampProps = {
  status: StampStatus;
  /** Plays the landing animation once, e.g. when a booking has just been cancelled. */
  land?: boolean;
  className?: string;
};

const baseClasses =
  'inline-block rounded-sm border-2 px-2 py-0.5 font-display text-sm font-extrabold uppercase tracking-widest';

/** A rubber-stamp status label, set a little crooked. */
export function Stamp({ status, land = false, className }: StampProps) {
  const stamp = stamps[status];

  if (land) {
    // Motion owns rotation and opacity here: Tailwind's -rotate-6 would add to its rotate.
    return (
      <motion.span
        data-testid="stamp"
        className={cn(baseClasses, stamp.className, className)}
        initial={{ scale: 1.4, rotate: 0, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: STAMP_OPACITY }}
        transition={spring}
      >
        {stamp.label}
      </motion.span>
    );
  }

  return (
    <span
      data-testid="stamp"
      className={cn(baseClasses, '-rotate-6 opacity-85', stamp.className, className)}
    >
      {stamp.label}
    </span>
  );
}
