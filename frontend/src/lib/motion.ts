import type { Transition, Variants } from 'motion/react';

// Shared timings from ui-context.md → Motion, so every animation feels the same.

/** For layout moves: cards sliding into place. */
export const spring = { type: 'spring', stiffness: 380, damping: 32 } satisfies Transition;

/** For opacity: things appearing and disappearing. */
export const fade = { duration: 0.18, ease: 'easeOut' } satisfies Transition;

/** Seconds between cards as a list enters. */
export const stagger = 0.04;

/** A list item that fades up 8px. Its parent sets `staggerChildren: stagger`. */
export const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: fade },
  exit: { opacity: 0, transition: fade },
} satisfies Variants;
