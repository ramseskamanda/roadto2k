// What to work on next, from your games, your practice and your rating. At most one thing from each.
import { NAMES } from '../content/ending-names.ts';
import { patterns } from './patterns.ts';
import type { Data, Played } from './store.ts';

export interface Tip { from: string; title: string; why: string; page: string }

export const LEVELS = [1350, 1500, 1650, 1800, 2000, 2200, 2500];
/** The first engine strength above a rating. */
export const levelFor = (rating: number) => LEVELS.find((l) => l > rating) ?? LEVELS.at(-1)!;

const side = (p: Played) => (p.color === 'white' ? 'White' : 'Black');
/** 4.5 becomes "4½" */
export const half = (n: number) => { const r = Math.round(n * 2) / 2; return r % 1 ? `${Math.floor(r) || ''}½` : String(r); };
/** "40 games as White in 30 days, 22 points (55%)" */
export const record = (p: Played) => `${p.games} ${p.games === 1 ? 'game' : 'games'} as ${side(p)} in 30 days, ${half(p.points)} ${p.points > 0 && p.points <= 1 ? 'point' : 'points'} (${Math.round((p.points / p.games) * 100)}%)`;
const learn = (name: string) => `openings/?learn=${encodeURIComponent(name)}`;

/** The opening that costs you the most points, if any does by more than the usual swing. Otherwise the one you play most. */
export function fromGames(played: Played[]): Tip | null {
  const missing = (p: Played) => p.expected - p.points;
  const worst = played.filter((p) => p.games >= 6 && missing(p) >= 0.45 * Math.sqrt(p.games)).sort((a, b) => missing(b) - missing(a))[0];
  if (worst) return {
    from: 'From your games', title: worst.name, page: learn(worst.name),
    why: `You scored ${half(worst.points)} from ${worst.games} games as ${side(worst)} in the last 30 days. Against those opponents, about ${half(worst.expected)} was par.`,
  };
  const most = played[0];
  return most?.games >= 3 ? {
    from: 'From your games', title: most.name, page: learn(most.name),
    why: `Your most played opening: ${most.games} games as ${side(most)} in the last 30 days. Knowing it a move deeper pays off most often.`,
  } : null;
}

/** The latest thing you got wrong and haven't got right since. */
export function fromPractice(items: Data['items'], skip = ''): Tip | null {
  const missed = Object.entries(items).filter(([, r]) => r.w && r.streak === 0).sort((a, b) => b[1].at - a[1].at)
    .flatMap(([k]) => {
      const kind = k.slice(0, k.indexOf(':')), id = k.slice(kind.length + 1);
      const mate = kind === 'mate' && patterns.find((p) => p.id === id), end = kind === 'end' && NAMES[id as keyof typeof NAMES];
      return mate ? [{ kind, title: mate.name, page: `checkmates/?learn=${id}` }] : end ? [{ kind, title: end, page: `endgames/?learn=${id}` }] : kind === 'op' && id !== skip ? [{ kind, title: id, page: learn(id) }] : [];
    });
  if (!missed.length) return null;
  const [{ kind, title, page }] = missed, more = missed.filter((m) => m.kind === kind).length - 1;
  const what = kind === 'mate' ? 'checkmate' : kind === 'end' ? 'endgame' : 'opening', others = more === 1 ? `one other ${what}` : `${more} other ${what}s`;
  return { from: 'From your practice', title, page, why: `You missed this one last time${more ? `, along with ${others}` : ''}. Have another look, then try again.` };
}

/** Something you haven't got to yet, or a better match for your rating. */
export function nextStep({ items, best, settings, rating }: Data): Tip | null {
  const from = 'Next step';
  const played = ['win', 'loss', 'draw'].some((k) => best[`play.${k}`]), level = +(settings['play.level'] ?? 1800);
  if (rating) {
    const right = levelFor(rating.now), page = `play/?level=${right}`;
    if (!played) return { from, title: 'Play it out', page, why: `Finish a real position against Stockfish at about ${right}${right > rating.now ? `, a step up from your ${rating.now} in ${rating.kind}` : ', its strongest setting here'}.` };
    if (level && Math.abs(level - right) >= 300) return { from, title: `Play it out at ${right}`, page, why: `Stockfish is set to about ${level}, and you're ${rating.now} in ${rating.kind}. About ${right} makes a closer fight.` };
  }
  if (!Object.keys(best).some((k) => k.startsWith('vision.'))) return { from, title: 'Vision', page: 'vision/', why: "You haven't timed yourself yet. See how many moves you can find in 60 seconds." };
  if (!Object.keys(NAMES).some((id) => items[`end:${id}`])) return { from, title: 'Endgames', page: 'endgames/', why: `${Object.keys(NAMES).length} endings worth knowing by heart, each with a simple rule. You haven't practised them yet.` };
  const unseen = patterns.filter((p) => !items[`mate:${p.id}`]);
  if (unseen.length) return { from, title: unseen[0].name, page: `checkmates/?learn=${unseen[0].id}`, why: `${unseen.length === 1 ? 'The only checkmate' : `One of ${unseen.length} checkmates`} you haven't been asked yet. Get to know it first.` };
  return null;
}

export function tips(d: Data): Tip[] {
  const played = d.user && d.played?.user === d.user ? d.played.list : [];
  // Somebody new gets the front page as it is.
  if (!played.length && !Object.keys(d.items).length) return [];
  const game = fromGames(played);
  return [game, fromPractice(d.items, game?.title), nextStep(d)].filter((t) => t !== null);
}
