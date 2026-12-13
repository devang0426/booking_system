import { z } from 'zod';

import { categoryEnum } from '../../db/schema.js';

// Stored uppercase, so "jazz-01" and "JAZZ-01" are the same code.
const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, 'Use 3 to 20 letters, digits or dashes.');

// Money is whole paise, never a fraction.
const paiseSchema = z.number().int().min(0);

// An ISO datetime with Z or an offset, parsed to a Date.
const dateTimeSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const eventInputSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: z.enum(categoryEnum.enumValues),
  startsAt: dateTimeSchema,
  ticketPrice: paiseSchema,
});

export const createEventSchema = eventInputSchema.extend({
  seatsAvailable: z.number().int().min(0),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;

// PUT replaces every editable field. Seats change only through add-seats, so
// seatsAvailable is named with a pointer there, and any other extra key is rejected.
export const updateEventSchema = eventInputSchema
  .extend({
    seatsAvailable: z.never({ error: 'Use add-seats to change seats.' }).optional(),
  })
  .strict();

export type UpdateEventBody = z.infer<typeof updateEventSchema>;

// Whole seats only, and a cap so a typo can't add millions.
export const addSeatsSchema = z.object({
  seats: z.number().int().min(1).max(10000),
});

export type AddSeatsBody = z.infer<typeof addSeatsSchema>;

// Query strings are text, so prices are coerced, then held to whole paise.
const queryPaiseSchema = z.coerce.number().int().min(0);

const searchTextSchema = z.string().trim().min(1).max(100);

// zod runs object refinements even after a field fails. Comparing only once both ends
// parsed means a bad value gets one error, not a second one about the range.
function bothParsed(first: string, second: string) {
  return (payload: z.core.ParsePayload): boolean =>
    !payload.issues.some((issue) => issue.path?.[0] === first || issue.path?.[0] === second);
}

export const searchQuerySchema = z
  .object({
    name: searchTextSchema.optional(),
    venue: searchTextSchema.optional(),
    category: z.enum(categoryEnum.enumValues).optional(),
    from: dateTimeSchema.optional(),
    to: dateTimeSchema.optional(),
    minPrice: queryPaiseSchema.optional(),
    maxPrice: queryPaiseSchema.optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    path: ['to'],
    message: 'Must be the same as or after "from".',
    when: bothParsed('from', 'to'),
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    {
      path: ['maxPrice'],
      message: 'Must be at least minPrice.',
      when: bothParsed('minPrice', 'maxPrice'),
    },
  );

export type SearchQuery = z.infer<typeof searchQuerySchema>;
