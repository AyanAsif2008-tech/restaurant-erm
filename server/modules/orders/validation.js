import { z, text, money } from '../../utils/validate.js';
import { METHODS } from './model.js';

export const payment = z.object({ method: z.enum(METHODS), amount: money.refine((n) => n > 0, 'Must be more than zero'), reference: z.string().max(80).optional() });
export const cancel = z.object({ reason: text(200) });
