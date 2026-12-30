// Vercel servers run in UTC, so every "day" is calculated in the restaurant's timezone.
export const dayKey = (date, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);

/** The UTC instant at which the given YYYY-MM-DD starts in the timezone. */
export function startOfDay(key, timeZone) {
  const utcMidnight = new Date(`${key}T00:00:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(utcMidnight).map((p) => [p.type, p.value]),
  );
  const asLocal = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return new Date(utcMidnight.getTime() - (asLocal - utcMidnight.getTime()));
}

export function addDays(key, days) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Turns ?from&to (YYYY-MM-DD, inclusive) into a { $gte, $lt } filter. */
export function range(from, to, timeZone) {
  const today = dayKey(new Date(), timeZone);
  const start = from || addDays(today, -29);
  const end = to || today;
  return { from: start, to: end, filter: { $gte: startOfDay(start, timeZone), $lt: startOfDay(addDays(end, 1), timeZone) } };
}
