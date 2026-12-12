import { z } from 'zod';

import { categoryEnum } from '../../db/schema.js';

export const eventInputSchema = z.object({
  code: z.string(),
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
