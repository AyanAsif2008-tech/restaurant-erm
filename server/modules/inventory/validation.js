import { z, text, money, qty, day, optionalText } from '../../utils/validate.js';

export const ingredient = z.object({ name: text(), unit: z.enum(['kg', 'g', 'l', 'ml', 'pcs']), minStock: money, costPerUnit: money });
export const movement = z.object({
  type: z.enum(['in', 'out', 'adjustment', 'wastage']),
  qty: z.coerce.number().min(0).max(1000000), // for "adjustment" this is the counted stock
  reason: optionalText(200),
  expiry: z.union([day, z.literal('')]).optional(),
  unitCost: z.coerce.number().min(0).optional(),
}).refine((m) => m.type === 'adjustment' || m.qty > 0, { path: ['qty'], message: 'Must be more than zero' });
export { qty };
