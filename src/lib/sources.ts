// Games come straight from two public APIs, called from the browser. No account access is needed.
import { Chess } from 'chess.js';
import type { Color } from './board.ts';
import { get, recent } from './chesscom.ts';
import { sample, shuffle } from './store.ts';

export interface Game {
  sans: string[]; white: string; black: string; result: string; about: string; url: string; you?: Color;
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
