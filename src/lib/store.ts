// Everything the site remembers lives in this browser's localStorage. There is no server.
export interface Rec { r: number; w: number; streak: number; at: number }
/** Your games with one opening and colour. `expected` is the score the ratings predicted. */
export interface Played { name: string; color: 'white' | 'black'; games: number; points: number; expected: number }
export interface Data {
  items: Record<string, Rec>;
  best: Record<string, number>;
  settings: Record<string, string>;
  /** Per day, right or wrong for each exercise answered so far. */
  daily: Record<string, boolean[]>;
  user?: string;
  start?: number;
  /** Your Chess.com rating when it was last looked up. */
  rating?: { now: number; kind: string };
  /** Worked out from your Chess.com games now and then. See played.ts. */
  played?: { user: string; at: number; list: Played[] };
}
const KEY = 'roadto2k';

function load(): Data {
  const empty: Data = { items: {}, best: {}, settings: {}, daily: {} };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return empty; }
}
export const read = load;
/** False if the browser refused to save. In private mode that's normal: you can play on without saving. */
export function save(d: Data): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; }
}
export function update(fn: (d: Data) => void) {
  const d = load();
  fn(d);
  save(d);
}

export function record(id: string, ok: boolean) {
  update((d) => {
    const x = (d.items[id] ??= { r: 0, w: 0, streak: 0, at: 0 });
    ok ? x.r++ : x.w++;
    x.streak = ok ? x.streak + 1 : 0;
    x.at = Date.now();
  });
}

/** "Known" means right the last two times in a row. */
export const known = (prefix: string) => Object.entries(load().items).filter(([k, v]) => k.startsWith(prefix) && v.streak >= 2).length;

const recent: string[] = [];
/** Random pick that favours new items and ones you have missed, and avoids recent repeats. */
export function pick<T>(items: T[], id: (t: T) => string): T {
  const { items: seen } = load();
  const block = new Set(recent.slice(-Math.min(10, Math.floor(items.length / 2))));
  const pool = items.filter((x) => !block.has(id(x)));
  const weights = pool.map((x) => {
    const s = seen[id(x)];
    if (!s) return 2;
    return s.streak === 0 ? 5 : 1 / s.streak;
  });
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  let chosen = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) if ((roll -= weights[i]) <= 0) { chosen = pool[i]; break; }
  recent.push(id(chosen));
  return chosen;
}

export const setting = (k: string, fallback: string) => load().settings[k] ?? fallback;
export const saveSetting = (k: string, v: string) => update((d) => { d.settings[k] = v; });
export function best(k: string, score: number) {
  const old = load().best[k] ?? 0;
  if (score > old) update((d) => { d.best[k] = score; });
  return { best: Math.max(old, score), isNew: score > old };
}
export const sample = <T,>(a: T[], rnd = Math.random): T => a[Math.floor(rnd() * a.length)];
export function shuffle<T>(a: T[], rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
