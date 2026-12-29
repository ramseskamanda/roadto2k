// The mating patterns, and why a mate is mate. No page code in here, so tests and the daily challenge can use it too.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import data from '../data/mates.json';

export interface Pattern { id: string; name: string; aka: string[]; how: string; like?: string[] }
export interface Position { p: string; fen: string; line: string; id?: string }
export const patterns = data.patterns as Pattern[];
export const positions = data.positions as Position[];

export const uci = (u: string) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
/** Positions of a pattern. `hard` keeps those that start two or more moves before the mate. */
export const examples = (p: Pattern, hard = false) => positions.filter((x) => x.p === p.id && (!hard || x.line.includes(' ')));

export interface Guard { piece: PieceSymbol; square: Square; checks: boolean; covers: Square[]; protects: Square[] }
export interface Trap { king: Square; guards: Guard[]; blocked: Square[] }

/** Who gives check, who takes away each square around the king, and which squares its own pieces fill. */
export function trap(mate: Chess): Trap {
  const loser = mate.turn(), winner = loser === 'w' ? 'b' : 'w';
  const king = mate.findPiece({ type: 'k', color: loser })[0];
  const checkers = mate.attackers(king, winner);
  // Without the king, so that squares behind it on the line of the check count as covered.
  const bare = new Chess(mate.fen());
  bare.remove(king);

  const blocked: Square[] = [];
  const open = new Map<Square, Square[]>();
  for (const df of [-1, 0, 1]) for (const dr of [1, 0, -1]) {
    const sq = (String.fromCharCode(king.charCodeAt(0) + df) + (+king[1] + dr)) as Square;
    if ((!df && !dr) || !/^[a-h][1-8]$/.test(sq)) continue;
    if (mate.get(sq)?.color === loser) blocked.push(sq);
    else open.set(sq, bare.attackers(sq, winner));
  }
  const guards = new Map<Square, Guard>();
  const guard = (square: Square) => {
    if (!guards.has(square)) guards.set(square, { piece: mate.get(square)!.type, square, checks: checkers.includes(square), covers: [], protects: [] });
    return guards.get(square)!;
  };
  checkers.forEach(guard);
  // Explain it with as few pieces as possible: whoever covers most of what is left goes first.
  while (open.size) {
    const count = new Map<Square, number>();
    for (const by of open.values()) for (const a of by) count.set(a, (count.get(a) ?? 0) + 1);
    const [top] = [...count].sort((a, b) => b[1] - a[1])[0];
    const g = guard(top);
    for (const [sq, by] of [...open]) if (by.includes(top)) { (mate.get(sq) ? g.protects : g.covers).push(sq); open.delete(sq); }
  }
  return { king, guards: [...guards.values()], blocked };
}
