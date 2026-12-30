import { z } from '../../utils/validate.js';
export const status = z.object({ status: z.enum(['preparing', 'ready', 'completed']) });
