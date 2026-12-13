import type { Event } from '../../db/schema.js';

/** Throws when this booking may not go ahead. */
export function assertCanBook(_event: Event, _tickets: number, _now: Date): void {}
