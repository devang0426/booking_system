import { useSyncExternalStore } from 'react';

/** Matches Tailwind's `md:` breakpoint (48rem). */
export const MD_UP = '(min-width: 48rem)';

/** Whether a CSS media query matches now. False where matchMedia doesn't exist (tests). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (!window.matchMedia) {
        return () => {};
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.(query).matches ?? false,
  );
}
