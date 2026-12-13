import { z } from 'zod';

/** The :id route param. A non-uuid is a 400, so it never reaches Postgres. */
export const idParamSchema = z.object({ id: z.uuid() });
