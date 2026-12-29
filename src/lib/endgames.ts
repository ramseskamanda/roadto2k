// Practising the basic mates: where they start, and when they are over.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { Ending } from '../content/endings.ts';
import { sample } from './store.ts';

const file = (s: string) => s.charCodeAt(0) - 97;
const apart = (a: string, b: string) => Math.max(Math.abs(file(a) - file(b)), Math.abs(+a[1] - +b[1]));
const squares = (files: string, ranks: string) => [...ranks].flatMap((r) => [...files].map((f) => (f + r) as Square));
const BOARD = squares('abcdefgh', '12345678'), MIDDLE = squares('cdef', '3456'), HOME = squares('abcdefgh', '12');
const shade = (s: string) => (file(s) + +s[1]) % 2;

/** A random position, White to move: Black's king in the middle, yours at home, and nothing of yours under attack. */
export function start(e: Ending, rnd = Math.random): string {
  for (;;) {
    const enemy = sample(MIDDLE, rnd), own = sample(HOME.filter((s) => apart(s, enemy) > 2), rnd);
    const at = e.pieces.map(() => sample(BOARD.filter((s) => s !== own && apart(s, enemy) > 1), rnd));
    const [a, b] = at;
    // Two rooks start on different lines. Two bishops need one of each colour.
    if (b && (a === b || (e.id === 'bishops' ? shade(a) === shade(b) : a[0] === b[0] || a[1] === b[1]))) continue;
    const c = new Chess();
    c.clear();
    c.put({ type: 'k', color: 'b' }, enemy);
    c.put({ type: 'k', color: 'w' }, own);
    at.forEach((s, i) => c.put({ type: e.pieces[i] as PieceSymbol, color: 'w' }, s));
    if (!c.isAttacked(enemy, 'w')) return c.fen();
  }
}

/** The squares Black's king can go to next. */
export function ways(c: Chess): Square[] {
  const black = new Chess(c.fen().replace(' w ', ' b '));
  return black.moves({ verbose: true }).map((m) => m.to);
}

/** Null while it is still going on. */
export function outcome(c: Chess): { won: boolean; title: string } | null {
  if (c.isCheckmate()) return { won: true, title: `Checkmate in ${c.history().length / 2 + 0.5} moves` };
  if (c.isStalemate()) return { won: false, title: 'Draw by stalemate' };
  if (c.isInsufficientMaterial()) return { won: false, title: 'Draw, not enough pieces left' };
  if (c.isDrawByFiftyMoves()) return { won: false, title: 'Draw, 50 moves are up' };
  if (c.isThreefoldRepetition()) return { won: false, title: 'Draw by repetition' };
  return null;
}
