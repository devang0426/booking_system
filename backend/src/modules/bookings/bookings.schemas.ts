import { z } from 'zod';

// No coercion: "2" is a string, not a ticket count.
export const bookTicketsSchema = z.object({
  tickets: z.number().int().min(1),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
