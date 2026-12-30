import { z, id, optionalId, text, optionalText, money, day } from '../../utils/validate.js';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
export const shift = z.object({ name: text(40), start: time, end: time });
export const employee = z.object({
  name: text(), position: text(60), phone: text(30), email: z.union([z.email(), z.literal('')]).optional(),
  salary: money, joinDate: day, shift: optionalId, user: optionalId, active: z.boolean().optional(),
});
export const attendance = z.object({ employee: id, status: z.enum(['on_duty', 'on_break', 'off_duty', 'absent']) });
export const leave = z.object({ employee: id, from: day, to: day, type: z.enum(['annual', 'sick', 'casual', 'unpaid']), reason: optionalText(300) })
  .refine((l) => l.to >= l.from, { path: ['to'], message: 'End date is before the start date' });
export const leaveStatus = z.object({ status: z.enum(['approved', 'rejected']) });
export const salary = z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM'), amount: money.refine((n) => n > 0), method: z.enum(['cash', 'card', 'online']) });
