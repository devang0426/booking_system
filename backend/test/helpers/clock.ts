import type { Clock } from '../../src/shared/clock.js';

/** A clock frozen at the given time. */
export function fixedClock(iso: string): Clock {
  const frozen = new Date(iso);

  return () => new Date(frozen);
}
