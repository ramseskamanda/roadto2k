// Which openings you play, and how they go, from your Chess.com games of the last 30 days.
import { recent } from './chesscom.ts';
import { read, update, type Played } from './store.ts';

const FRESH = 6 * 3600_000;

/** What was worked out last time, if it was for the connected account. */
export function lastPlayed(): Played[] | null {
  const { user, played } = read();
  return user && played?.user === user ? played.list : null;
}
/** Looks again if that was a while ago. Null if there was nothing new to do. */
export async function refreshPlayed(): Promise<Played[] | null> {
  const { user, played } = read();
  if (!user || (played?.user === user && Date.now() - played.at < FRESH)) return null;
  const [{ tally }, games] = await Promise.all([import('./tally.ts'), recent(user)]);
  const list = tally(games, user);
  update((d) => { if (d.user === user) d.played = { user, at: Date.now(), list }; });
  return list;
}
