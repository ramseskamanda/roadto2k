// Games come straight from two public APIs, called from the browser. No account access is needed.
import { Chess } from 'chess.js';
import type { Color } from './board.ts';
import { sample, shuffle } from './store.ts';

export interface Game {
  sans: string[]; white: string; black: string; result: string; about: string; url: string; you?: Color;
}
const DAY = 86400_000;
const CC = 'https://api.chess.com/pub/player/';

async function get(url: string): Promise<Response> {
  try { return await fetch(url); } catch { throw new Error(`Couldn't reach ${new URL(url).hostname}. Check your connection and try again.`); }
}

export interface Profile { username: string; rapid?: number; blitz?: number; bullet?: number }
export async function profile(user: string): Promise<Profile> {
  const name = user.trim().toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(name)) throw new Error('Chess.com usernames use letters, numbers, dashes and underscores.');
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

const result = (pgn: string) => (pgn.match(/\[Result "([^"]+)"\]/)?.[1] ?? '*').replace('1/2-1/2', '½–½').replace('-', '–');
const moves = (pgn: string) => { const c = new Chess(); c.loadPgn(pgn); return c.history(); };
export const MIN_PLIES = 30;

export async function myGame(user: string): Promise<Game> {
  const games = await recent(user);
  if (!games.length) throw new Error(`No games in the last 30 days for ${user}.`);
  for (const g of shuffle(games)) {
    let sans: string[];
    try { sans = moves(g.pgn); } catch { continue; }
    if (sans.length < MIN_PLIES) continue;
    const date = new Date(g.end_time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    return {
      sans, white: `${g.white.username} (${g.white.rating})`, black: `${g.black.username} (${g.black.rating})`,
      result: result(g.pgn), about: `Your ${g.time_class} game of ${date}`, url: g.url,
      you: g.white.username.toLowerCase() === user.toLowerCase() ? 'white' : 'black',
    };
  }
  throw new Error(`None of your games from the last 30 days reached move ${MIN_PLIES / 2}.`);
}

/** "Carlsen, Magnus" → "Magnus Carlsen" */
const person = (n: string) => n.split(', ').reverse().join(' ');

/** A random opening from our list, then a random top game that reached it in the Lichess masters database. */
export async function masterGame(openings: string[]): Promise<Game> {
  for (let i = 0; i < 6; i++) {
    const c = new Chess();
    for (const s of sample(openings).split(' ')) c.move(s);
    const r = await get(`https://explorer.lichess.ovh/masters?topGames=15&moves=0&fen=${encodeURIComponent(c.fen())}`);
    if (r.status === 429) throw new Error('Lichess asked us to slow down. Wait a minute and try again.');
    if (!r.ok) throw new Error(`The masters database answered with error ${r.status}. Try again later.`);
    const top = (await r.json()).topGames ?? [];
    if (!top.length) continue;
    const g = sample(top) as any;
    const p = await get(`https://explorer.lichess.ovh/masters/pgn/${g.id}`);
    if (!p.ok) continue;
    const pgn = await p.text();
    const sans = moves(pgn);
    if (sans.length < MIN_PLIES) continue;
    const tag = (t: string) => pgn.match(new RegExp(`\\[${t} "([^"]*)"\\]`))?.[1] ?? '';
    return {
      sans, white: `${person(g.white.name)} (${g.white.rating})`, black: `${person(g.black.name)} (${g.black.rating})`,
      result: result(pgn), about: [tag('Event'), tag('Event').includes(g.year) ? '' : g.year].filter(Boolean).join(', '), url: `https://lichess.org/import/master/${g.id}/white`,
    };
  }
  throw new Error("Couldn't find a master game this time. Try again.");
}
