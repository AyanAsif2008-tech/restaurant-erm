export { feedback } from '../customers/validation.js';
import { z, optionalText } from '../../utils/validate.js';
import { order as posOrder } from '../pos/validation.js';

// Only what a customer may choose. Table, discounts, points and payment are never accepted.
export const order = z.object({
  type: z.enum(['takeaway', 'delivery'], 'Choose takeaway or delivery'),
  items: posOrder.shape.items,
  deliveryAddress: optionalText(300),
  notes: optionalText(300),
}).refine((o) => o.type !== 'delivery' || o.deliveryAddress, { path: ['deliveryAddress'], message: 'Enter the delivery address' });
