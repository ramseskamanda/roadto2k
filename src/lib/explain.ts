import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const HOME: Partial<Record<PieceSymbol, string>> = { n: 'b1 g1 b8 g8', b: 'c1 f1 c8 f8' };

export const epd = (c: Chess) => c.fen().split(' ').slice(0, 4).join(' ');

/** What the moved piece now attacks that is worth more than it, or undefended. */
function targets(after: Chess, m: Move): string[] {
  const foe: Color = m.color === 'w' ? 'b' : 'w';
  const me = VALUE[m.promotion ?? m.piece];
  const out: string[] = [];
  for (const row of after.board()) for (const p of row) {
    if (!p || p.color !== foe || p.type === 'k') continue;
    if (!after.attackers(p.square, m.color).includes(m.to as Square)) continue;
    const guarded = after.attackers(p.square, foe).length > 0;
    if (VALUE[p.type] > me || !guarded) out.push(`the ${NAME[p.type]} on ${p.square}`);
  }
  return out;
}

/** A plain factual description of a move, used where no hand-written reason exists. */
export function describe(before: Chess, m: Move, previous?: Move): string {
  const after = new Chess(before.fen());
  after.move(m.san);
  const bits: string[] = [];
  if (m.isKingsideCastle() || m.isQueensideCastle()) return `Castles ${m.isKingsideCastle() ? 'short' : 'long'}: the king gets safe and the rook joins the game.`;
  const piece = NAME[m.piece];
  if (m.captured) bits.push(previous?.captured && previous.to === m.to ? `Recaptures on ${m.to} with the ${piece}` : `Takes the ${NAME[m.captured]} on ${m.to}`);
  else if (m.piece === 'b' && ['b2', 'g2', 'b7', 'g7'].includes(m.to)) bits.push('Puts the bishop on the long diagonal');
  else if (HOME[m.piece]?.includes(m.from)) bits.push(`Develops the ${piece} to ${m.to}`);
  else if (m.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(m.to)) bits.push('Claims space in the centre');
  else if (m.piece === 'p') bits.push(`Pushes the pawn to ${m.to}`);
  else bits.push(`Moves the ${piece} to ${m.to}`);
  const hit = targets(after, m).slice(0, 2);
  if (after.isCheckmate()) bits.push('giving checkmate');
  else if (after.inCheck()) bits.push('with check');
  if (hit.length) bits.push(`${after.inCheck() ? 'also ' : ''}attacking ${hit.join(' and ')}`);
  return `${bits.join(', ')}.`;
}

export interface Step { san: string; why: string; written: boolean; from: string; to: string; fen: string }
export function steps(sans: string[], notes: Record<string, string>): Step[] {
  const c = new Chess();
  let prev: Move | undefined;
  return sans.map((san) => {
    const before = new Chess(c.fen());
    const m = c.move(san);
    const note = notes[`${epd(c)} ${m.san}`];
    const why = note ?? describe(before, m, prev);
    prev = m;
    return { san: m.san, why, written: !!note, from: m.from, to: m.to, fen: c.fen() };
  });
}

/** "1.e4 e5 2.Nf3" */
export const notation = (sans: string[], startPly = 0) =>
  sans.map((s, i) => { const p = i + startPly; return p % 2 === 0 ? `${p / 2 + 1}.${s}` : i === 0 ? `${(p - 1) / 2 + 1}...${s}` : s; }).join(' ');
