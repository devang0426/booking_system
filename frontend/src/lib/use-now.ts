import { useEffect, useState } from 'react';

const ONE_MINUTE = 60_000;

/** The current time, updated every minute, so "started" flips while a page is open. */
export function useNow(intervalMs = ONE_MINUTE): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
