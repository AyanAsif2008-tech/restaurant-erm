import { z, id, text } from '../../utils/validate.js';
import { PERMISSIONS } from '../../utils/permissions.js';

export const password = z.string().min(8, 'Use at least 8 characters').max(72);
export const createUser = z.object({ name: text(), email: z.email(), password, role: id, active: z.boolean().optional() });
export const updateUser = z.object({ name: text(), email: z.email(), password: z.union([password, z.literal('')]), role: id, active: z.boolean() }).partial();
export const rolePermissions = z.object({ permissions: z.array(z.enum(Object.keys(PERMISSIONS))) });
