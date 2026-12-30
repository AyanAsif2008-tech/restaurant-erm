import { z, id, optionalId, text } from '../../utils/validate.js';

export const table = z.object({ name: text(30), seats: z.coerce.number().int().min(1).max(50), area: text(40) });
export const tableState = z.object({ waiter: optionalId, status: z.enum(['available', 'cleaning']).optional() });
export const transfer = z.object({ to: id });
export const reservation = z.object({
  table: id, customerName: text(80), phone: text(30), guests: z.coerce.number().int().min(1).max(50),
  from: z.coerce.date(), minutes: z.coerce.number().int().min(30).max(480).default(90),
});
export const reservationStatus = z.object({ status: z.enum(['seated', 'completed', 'cancelled', 'no_show']) });
