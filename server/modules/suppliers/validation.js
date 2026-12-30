import { z, id, text, optionalText, qty, money, day } from '../../utils/validate.js';
export { payment } from '../orders/validation.js';

export const supplier = z.object({ name: text(), contact: optionalText(80), phone: text(30), email: z.union([z.email(), z.literal('')]).optional(), address: optionalText() });
export const purchase = z.object({ supplier: id, items: z.array(z.object({ ingredient: id, qty, unitCost: money })).min(1).max(60), notes: optionalText() });
export const receive = z.object({ items: z.array(z.object({ ingredient: id, qty: z.coerce.number().min(0), expiry: z.union([day, z.literal('')]).optional() })).min(1) });
