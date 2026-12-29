// Which openings you play, and how they go, from your Chess.com games of the last 30 days.
import type { Color } from './board.ts';
import { byName, nameOf } from './openings.ts';
import { recent, type Archived } from './sources.ts';
import { read, update, type Played } from './store.ts';

const FRESH = 6 * 3600_000;

/** The first moves of a PGN, without replaying the game: there can be hundreds. */
export function firstMoves(pgn: string, most = 40): string[] {
  return pgn.replace(/^\[.*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').split(/\s+/)
    .map((t) => t.replace(/^\d+\.+/, '').replace(/[!?]+$/, ''))
    .filter((t) => t && !/^(\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(t)).slice(0, most);
}

/** The points a player this strong is expected to score against that opponent. */
export const expected = (me: number, foe: number) => 1 / (1 + 10 ** ((foe - me) / 400));

/** Rated games, by opening and colour, most played first. */
export function tally(games: Archived[], user: string): Played[] {
  const rows = new Map<string, Played & { names: Record<string, number> }>();
  for (const g of games) {
    const color: Color = g.white.username.toLowerCase() === user.toLowerCase() ? 'white' : 'black';
    const me = g[color], foe = g[color === 'white' ? 'black' : 'white'];
    const name = g.rated && nameOf(firstMoves(g.pgn));
    if (!name) continue;
    const family = name.split(':')[0], key = `${color} ${family}`;
    let row = rows.get(key);
    if (!row) rows.set(key, row = { name: family, color, games: 0, points: 0, expected: 0, names: {} });
    row.games++;
    row.points += me.result === 'win' ? 1 : foe.result === 'win' ? 0 : 0.5;
    row.expected += expected(me.rating, foe.rating);
    row.names[name] = (row.names[name] ?? 0) + 1;
  }
  return [...rows.values()].sort((a, b) => b.games - a.games).map(({ names, ...row }) => ({
    ...row,
    expected: Math.round(row.expected * 10) / 10,
    // A few families have no page of their own. Use the variation that came up most.
    name: byName.has(row.name) ? row.name : Object.entries(names).sort((a, b) => b[1] - a[1])[0][0],
  }));
}

/** What was worked out last time, if it was for the connected account. */
export function lastPlayed(): Played[] | null {
  const { user, played } = read();
  return user && played?.user === user ? played.list : null;
}
/** Looks again if that was a while ago. Null if there was nothing new to do. */
export async function refreshPlayed(): Promise<Played[] | null> {
  const { user, played } = read();
  if (!user || (played?.user === user && Date.now() - played.at < FRESH)) return null;
  const list = tally(await recent(user), user);
  update((d) => { if (d.user === user) d.played = { user, at: Date.now(), list }; });
  return list;
}
