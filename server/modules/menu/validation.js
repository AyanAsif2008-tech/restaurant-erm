import { z, id, optionalId, text, optionalText, money, qty, image } from '../../utils/validate.js';

export const category = z.object({ name: text(), image: image.optional(), sort: z.coerce.number().int().optional() });
export const product = z.object({
  name: text(), category: id, description: optionalText(), image: image.optional(), price: money,
  variations: z.array(z.object({ name: text(40), price: money })).max(10).optional(),
  addons: z.array(z.object({ name: text(40), price: money, ingredient: optionalId, qty: z.coerce.number().min(0).optional() })).max(15).optional(),
  available: z.boolean().optional(),
});
export const recipe = z.object({
  variation: z.string().max(40).default(''),
  items: z.array(z.object({ ingredient: id, qty })).max(30),
});
