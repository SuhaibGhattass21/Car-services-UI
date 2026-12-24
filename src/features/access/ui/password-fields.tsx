'use client';

import { z } from 'zod';

/** The portal checks only that the two match and that something was typed: the password rules are the server's. */
export const newPassword = z
  .object({ password: z.string().min(1, 'required'), confirm: z.string().min(1, 'required') })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'mismatch' });
