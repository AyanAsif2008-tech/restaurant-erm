import { z, text, optionalText, money, image } from '../../utils/validate.js';

const timezone = z.string().refine((tz) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}, 'Unknown timezone');
const percent = z.coerce.number().min(0).max(100);

export const upload = z.object({ data: z.string().max(400000, 'Image is too large').regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Unsupported image') });

export const restaurantInput = z.object({ name: text(), address: optionalText(), phone: optionalText(40), email: optionalText(), logo: image.optional() });
export const configInput = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/, 'Use a 3 letter code such as PKR'),
  timezone, taxName: text(20), taxRate: percent, serviceChargeRate: percent, deliveryFee: money,
  maxDiscountPercent: percent, invoicePrefix: text(10), invoiceFooter: optionalText(200),
  allowNegativeStock: z.boolean(), loyaltySpendPerPoint: z.coerce.number().min(1),
  loyaltyPointValue: money, expiryAlertDays: z.coerce.number().int().min(1).max(365),
}).partial();
export const branchInput = z.object({ name: text(), address: optionalText(), phone: optionalText(40), active: z.boolean().optional() });
