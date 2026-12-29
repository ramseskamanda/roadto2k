// Practising the endings: where they start, and when they are over.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { Ending } from '../content/endings.ts';
import { sample } from './store.ts';

const file = (s: string) => s.charCodeAt(0) - 97;
const apart = (a: string, b: string) => Math.max(Math.abs(file(a) - file(b)), Math.abs(+a[1] - +b[1]));
const squares = (files: string, ranks: string) => [...ranks].flatMap((r) => [...files].map((f) => (f + r) as Square));
const BOARD = squares('abcdefgh', '12345678'), MIDDLE = squares('cdef', '3456'), HOME = squares('abcdefgh', '12');
const INNER = squares('bcdefg', '234567'), EDGE = BOARD.filter((s) => !INNER.includes(s));
const shade = (s: string) => (file(s) + +s[1]) % 2;

/** A position to practise: one of the ending's own, half the time mirrored, or a random one. */
export function start(e: Ending, rnd = Math.random): string {
  if (e.starts) {
    const board = sample(e.starts, rnd);
    return `${rnd() < 0.5 ? board : board.split('/').map((r) => [...r].reverse().join('')).join('/')} ${e.you === 'black' ? 'b' : 'w'} - - 0 1`;
  }
  // White to move and nothing of yours under attack. Black's king starts in the middle and yours at home. With bishop and
  // knight, Black's king is on the edge already and yours close by, because that's where the hard part begins.
  const late = e.id === 'knight', pieces = e.pieces!;
  for (;;) {
    const enemy = sample(late ? EDGE : MIDDLE, rnd), own = sample(late ? MIDDLE.filter((s) => apart(s, enemy) < 4) : HOME.filter((s) => apart(s, enemy) > 2), rnd);
    if (!own) continue;
    const at = pieces.map(() => sample((late ? INNER : BOARD).filter((s) => s !== own && apart(s, enemy) > 1), rnd));
    const [a, b] = at;
    // Two rooks start on different lines. Two bishops need one of each colour.
    if (b && (a === b || (e.id === 'bishops' ? shade(a) === shade(b) : e.id === 'rooks' && (a[0] === b[0] || a[1] === b[1])))) continue;
    const c = new Chess();
    c.clear();
    c.put({ type: 'k', color: 'b' }, enemy);
    c.put({ type: 'k', color: 'w' }, own);
    at.forEach((s, i) => c.put({ type: pieces[i] as PieceSymbol, color: 'w' }, s));
    if (!c.isAttacked(enemy, 'w')) return c.fen();
  }
}

/** The squares Black's king can go to next. */
export function ways(c: Chess): Square[] {
  const black = new Chess(c.fen().replace(' w ', ' b '));
  return black.moves({ verbose: true }).map((m) => m.to);
}

/** The key squares of White's pawn: two ranks ahead of it, on its file and next to it. Past the middle they no longer matter. */
export function keys(c: Chess): Square[] {
  const [pawn] = c.findPiece({ type: 'p', color: 'w' });
  if (!pawn || +pawn[1] > 4) return [];
  return [-1, 0, 1].map((x) => (String.fromCharCode(pawn.charCodeAt(0) + x) + (+pawn[1] + 2)) as Square).filter((s) => BOARD.includes(s));
}

/** How long you have to hold a draw. */
export const HOLD = 20;

/**
 * Null while it is still going on. `cp` is Stockfish's score from White's side, for the position before its last move. In these
 * endings a draw scores close to 0 and a win at least 290, so it shows at once when you let the result slip.
 */
export function outcome(c: Chess, goal: Ending['goal'] = 'mate', cp?: number): { won: boolean; title: string } | null {
  const hold = goal === 'hold', n = Math.ceil(c.history().length / 2), moves = `${n} ${n === 1 ? 'move' : 'moves'}`;
  if (c.isCheckmate()) return { won: !hold && c.turn() === 'b', title: `Checkmate in ${moves}` };
  if (c.isStalemate()) return { won: hold, title: 'Draw by stalemate' };
  if (c.isInsufficientMaterial()) return { won: hold, title: 'Draw, not enough pieces left' };
  if (c.isDrawByFiftyMoves()) return { won: hold, title: 'Draw, 50 moves are up' };
  if (c.isThreefoldRepetition()) return { won: hold, title: 'Draw by repetition' };
  if (goal === 'mate') return null;
  if (hold) return cp === undefined ? null : cp > 250 ? { won: false, title: 'The draw is gone' } : n >= HOLD ? { won: true, title: `Held for ${moves}` } : null;
  if (c.turn() === 'b') {
    const last = c.history({ verbose: true }).at(-1), taken = c.moves({ verbose: true }).filter((m) => m.captured).map((m) => m.to);
    const queen = c.findPiece({ type: 'q', color: 'w' }).some((s) => !taken.includes(s));
    if (goal === 'promote' && queen) return { won: true, title: `A new queen in ${moves}` };
    if (goal === 'promote' && last?.promotion === 'r' && !taken.includes(last.to)) return { won: true, title: `A new rook in ${moves}` };
    if (goal === 'stop' && queen && !c.board().flat().some((p) => p?.color === 'b' && p.type !== 'k')) return { won: true, title: `Pawn taken in ${moves}` };
  }
  return cp !== undefined && cp < 150 ? { won: false, title: 'The win is gone' } : null;
}
