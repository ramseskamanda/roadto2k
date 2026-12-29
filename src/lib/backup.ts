// Saving progress to a file and loading it back. Loading adds to what this browser has and never takes away.
import { isUsername } from './chesscom.ts';
import type { Data, Rec } from './store.ts';

const APP = 'roadto2k';
/** Leaves out your rating and the openings from your games: any browser can look those up again. */
export const pack = ({ played, rating, ...data }: Data, day: string) => JSON.stringify({ app: APP, version: 1, day, data }, null, 1);

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
/** The entries that have the right shape. */
const only = <T,>(x: unknown, ok: (v: unknown, k: string) => boolean) =>
  Object.fromEntries(Object.entries(isObject(x) ? x : {}).filter(([k, v]) => k !== '__proto__' && ok(v, k))) as Record<string, T>;

export function unpack(text: string): Data {
  let file: unknown;
  try { file = JSON.parse(text); } catch { /* handled below */ }
  if (!isObject(file) || file.app !== APP || !isObject(file.data)) throw new Error("That file isn't a Road to 2k backup.");
  if (file.version !== 1) throw new Error('That backup comes from a newer version of the site. Refresh the page and try again.');
  const d = file.data;
  return {
    items: only<Rec>(d.items, (v) => isObject(v) && [v.r, v.w, v.streak, v.at].every(isCount)),
    best: only<number>(d.best, isCount),
    settings: only<string>(d.settings, (v) => typeof v === 'string'),
    daily: only<boolean[]>(d.daily, (v, k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v) && v.every((x) => typeof x === 'boolean')),
    user: typeof d.user === 'string' && isUsername(d.user) ? d.user : undefined,
    start: isCount(d.start) ? d.start : undefined,
  };
}

/** Both together: every day from either, the latest result for each question, the better scores, and the file's settings. */
export function merge(here: Data, file: Data): Data {
  const items = { ...here.items }, best = { ...here.best }, daily = { ...here.daily };
  for (const [k, v] of Object.entries(file.items)) if (!items[k] || v.at > items[k].at) items[k] = v;
  for (const [k, v] of Object.entries(file.best)) best[k] = Math.max(best[k] ?? 0, v);
  for (const [k, v] of Object.entries(file.daily)) if (v.length > (daily[k]?.length ?? 0)) daily[k] = v;
  return { ...here, items, best, daily, settings: { ...here.settings, ...file.settings }, user: file.user ?? here.user, start: file.start ?? here.start };
}
