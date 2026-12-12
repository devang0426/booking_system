import { z } from 'zod';

import { categoryEnum } from '../../db/schema.js';

// Stored uppercase, so "jazz-01" and "JAZZ-01" are the same code.
const codeSchema = z.string().trim().toUpperCase();

export const eventInputSchema = z.object({
  code: codeSchema,
  name: z.string(),
  venue: z.string(),
  category: z.enum(categoryEnum.enumValues),
  startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  ticketPrice: z.number(),
});

export const createEventSchema = eventInputSchema.extend({
  seatsAvailable: z.number(),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;
