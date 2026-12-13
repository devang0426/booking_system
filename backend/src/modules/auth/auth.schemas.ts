import { z } from 'zod';

// Normalise before checking the format, so " A@B.com " is stored as "a@b.com".
const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const registerSchema = z.object({
  name: z.string().trim().min(1),
  email: emailSchema,
  password: z.string().min(8),
});

export type RegisterBody = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export type LoginBody = z.infer<typeof loginSchema>;

export const demoLoginSchema = z.object({
  role: z.enum(['user', 'admin']),
});

export type DemoLoginBody = z.infer<typeof demoLoginSchema>;
