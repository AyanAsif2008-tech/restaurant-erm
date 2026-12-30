import { z } from 'zod';

export const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const optionalId = z.union([id, z.literal(''), z.null()]).transform((v) => v || null).optional();
export const text = (max = 120) => z.string().trim().min(1, 'Required').max(max);
export const optionalText = (max = 500) => z.string().trim().max(max).optional();
export const money = z.coerce.number().min(0).max(100000000);
export const qty = z.coerce.number().positive().max(1000000);
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
export const image = z.string().max(200)
  .regex(/^($|\/food\/[a-z-]+\.webp$|\/api\/images\/[a-f\d]{24}$)/, 'Unsupported image');
export { z };
