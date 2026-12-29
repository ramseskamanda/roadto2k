// Everything we ask Chess.com. Its API is public and read-only, needs no key, and is called from the visitor's own browser.
const DAY = 86400_000;
const CC = 'https://api.chess.com/pub/player/';

export async function get(url: string): Promise<Response> {
  try { return await fetch(url); } catch { throw new Error(`Couldn't reach ${new URL(url).hostname}. Check your connection and try again.`); }
}

/** Names go into the address we ask for, so nothing else may pass as one. */
export const isUsername = (name: string) => /^[a-z0-9_-]{1,50}$/i.test(name);

export interface Profile { username: string; rapid?: number; blitz?: number; bullet?: number }
export async function profile(user: string): Promise<Profile> {
  const name = user.trim().toLowerCase();
  if (!isUsername(name)) throw new Error('Chess.com usernames use letters, numbers, dashes and underscores.');
  const r = await get(`${CC}${name}/stats`);
  if (r.status === 404) throw new Error(`Chess.com has no player called ${user.trim()}.`);
  if (!r.ok) throw new Error(`Chess.com answered with error ${r.status}. Try again in a minute.`);
  const s = await r.json();
  return { username: user.trim(), rapid: s.chess_rapid?.last?.rating, blitz: s.chess_blitz?.last?.rating, bullet: s.chess_bullet?.last?.rating };
}

interface Side { username: string; rating: number; result: string }
/** A game as Chess.com's archive has it. */
export interface Archived { pgn: string; rules: string; rated: boolean; time_class: string; end_time: number; url: string; white: Side; black: Side }
let cache: { user: string; games: Archived[] } | null = null;
/** The last 30 days. */
export async function recent(user: string): Promise<Archived[]> {
  const name = user.toLowerCase();
  if (!isUsername(name)) throw new Error('That is not a Chess.com username.');
  if (cache?.user === name) return cache.games;
  const since = Date.now() - 30 * DAY;
  const months: string[] = [];
  for (let t = since; ; t += DAY) {
    const d = new Date(Math.min(t, Date.now()));
    const m = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!months.includes(m)) months.push(m);
    if (t >= Date.now()) break;
  }
  const games: Archived[] = [];
  for (const m of months) {
    const r = await get(`${CC}${name}/games/${m}`);
    if (r.status === 404) continue;
    if (!r.ok) throw new Error(`Chess.com answered with error ${r.status}. Try again in a minute.`);
    games.push(...(await r.json()).games);
  }
  const usable = games.filter((g) => g.rules === 'chess' && g.pgn && g.end_time * 1000 >= since);
  cache = { user: name, games: usable };
  return usable;
}
