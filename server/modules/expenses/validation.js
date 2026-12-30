import { z, text, money, day } from '../../utils/validate.js';
import { EXPENSE_CATEGORIES } from './model.js';

export const expense = z.object({
  category: z.enum(EXPENSE_CATEGORIES), description: text(200), amount: money.refine((n) => n > 0, 'Must be more than zero'),
  method: z.enum(['cash', 'card', 'online']), date: day,
});
