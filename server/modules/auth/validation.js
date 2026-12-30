import { z, text, optionalText, image } from '../../utils/validate.js';
import { password } from '../users/validation.js';

export const login = z.object({ email: z.email(), password: z.string().min(1).max(72) });
export const changePassword = z.object({ current: z.string().min(1), next: password });

// Super Admin can never be requested.
export const STAFF_ROLES = ['manager', 'cashier', 'waiter', 'chef', 'inventory_manager', 'accountant'];
export const staffSignup = z.object({ name: text(80), email: z.email(), password, role: z.enum(STAFF_ROLES) });
export const customerSignup = z.object({
  name: text(80), email: z.email(), password, address: optionalText(200),
  phone: z.string().trim().max(30).refine((v) => v.replace(/\D/g, '').length >= 7, 'Enter a full phone number'),
});

export const profileInput = z.object({
  name: text(80), email: z.email(), phone: optionalText(30), address: optionalText(200),
  photo: image.optional(), currentPassword: z.string().max(72).optional(),
});
export { upload } from '../settings/validation.js';
