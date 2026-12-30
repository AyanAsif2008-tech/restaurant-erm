import { z, text, optionalText } from '../../utils/validate.js';

export const customer = z.object({ name: text(), phone: text(30), email: z.union([z.email(), z.literal('')]).optional(), address: optionalText() });
export const feedback = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: optionalText() });
export const points = z.object({ points: z.coerce.number().int().refine((n) => n !== 0, 'Cannot be zero'), note: text(200) });
