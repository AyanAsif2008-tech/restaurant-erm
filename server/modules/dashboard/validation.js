import { z } from '../../utils/validate.js';
export const query = z.object({ chart: z.enum(['week', 'month']).catch('week') });
