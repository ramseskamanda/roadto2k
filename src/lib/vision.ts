import { Chess, type Move } from 'chess.js';
import { positions } from './mates.ts';
import { sample } from './store.ts';

// Middlegames from real games. From there any legal move may be asked for.
const fens = positions.filter((p) => p.id).map((p) => p.fen);

export function dealMove(rnd = Math.random): { fen: string; move: Move } {
  const fen = sample(fens, rnd);
  const all = new Chess(fen).moves({ verbose: true });
  // Pick the piece first, or most questions would be queen moves.
  const piece = sample([...new Set(all.map((m) => m.piece))], rnd);
  return { fen, move: sample(all.filter((m) => m.piece === piece), rnd) };
}
