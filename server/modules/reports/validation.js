import { z, day } from '../../utils/validate.js';

export const query = z.object({
  from: day.optional(), to: day.optional(),
  groupBy: z.enum(['day', 'week', 'month']).default('day'),
  format: z.enum(['json', 'xlsx', 'pdf']).default('json'),
});
export const TYPES = ['sales', 'products', 'inventory', 'expenses', 'financial'];
