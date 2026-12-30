import { z, id, optionalId, optionalText } from '../../utils/validate.js';
import { payment } from '../orders/validation.js';

const item = z.object({
  product: id,
  variation: z.string().max(40).optional(),
  addons: z.array(z.string().max(40)).max(15).default([]),
  qty: z.coerce.number().int().min(1).max(100),
  notes: optionalText(200),
});
const items = z.array(item).min(1, 'Add at least one item').max(60);

export const order = z.object({
  type: z.enum(['dine_in', 'takeaway', 'delivery']),
  items,
  table: optionalId,
  customer: optionalId,
  customerName: optionalText(80),
  phone: optionalText(30),
  deliveryAddress: optionalText(300),
  notes: optionalText(300),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  redeemPoints: z.coerce.number().int().min(0).default(0),
  payment: payment.optional(),
}).superRefine((o, ctx) => {
  if (o.type === 'dine_in' && !o.table) ctx.addIssue({ code: 'custom', path: ['table'], message: 'Choose a table' });
  if (o.type === 'delivery' && (!o.deliveryAddress || !o.phone)) ctx.addIssue({ code: 'custom', path: ['deliveryAddress'], message: 'Delivery needs an address and phone number' });
});
export const moreItems = z.object({ items });
