// Which days the daily challenge was done. Kept apart from daily.ts so the home page doesn't load every exercise.
export const LENGTH = 10;

/** A day in the player's own time zone, as "2027-01-31". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Noon keeps clock changes from ever moving a date to its neighbour. */
export const dayDate = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (key: string, n: number) => { const d = dayDate(key); d.setDate(d.getDate() + n); return dayKey(d); };

export type Days = Record<string, boolean[]>;
export const isDone = (days: Days, day: string) => (days[day]?.length ?? 0) >= LENGTH;
export const score = (days: Days, day: string) => (days[day] ?? []).filter(Boolean).length;
/** Days in a row up to today. Today only counts once it's done, but doesn't break the run before that. */
export function streak(days: Days, today: string): number {
  let day = isDone(days, today) ? today : addDays(today, -1), n = 0;
  while (isDone(days, day)) { n++; day = addDays(day, -1); }
  return n;
}
/** The most days in a row there have ever been. */
export function longest(days: Days): number {
  let most = 0;
  for (const first of Object.keys(days)) {
    if (!isDone(days, first) || isDone(days, addDays(first, -1))) continue;
    let n = 0;
    for (let day = first; isDone(days, day); day = addDays(day, 1)) n++;
    most = Math.max(most, n);
  }
  return most;
}
