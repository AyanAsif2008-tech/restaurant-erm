export function makeFormatters(config) {
  const timeZone = config?.timezone || 'Asia/Karachi';
  const number = new Intl.NumberFormat('en-PK', { style: 'currency', currency: config?.currency || 'PKR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const date = (options) => (value) => (value ? new Intl.DateTimeFormat('en-GB', { timeZone, ...options }).format(new Date(value)) : '');
  return {
    money: (value) => number.format(value || 0),
    date: date({ day: 'numeric', month: 'short', year: 'numeric' }),
    dateTime: date({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    time: date({ hour: '2-digit', minute: '2-digit' }),
    todayKey: () => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date()),
  };
}

export const label = (value) => String(value ?? '').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Shrinks a chosen photo so it can be stored in the database (Vercel has no file storage). */
export async function resizeImage(file, size = 480) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.82);
}
