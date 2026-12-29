// One question each. The trainers ask them endlessly; the daily challenge asks a fixed set.
// The opening ones are in opening-exercises.ts, so that other pages don't download the opening book.
import { Chess } from 'chess.js';
import { arrow, turn, type Board, type Color } from './board.ts';
import { gradeMate } from './match.ts';
import type { Position } from './mates.ts';
import { patterns, uci, type Pattern } from './patterns.ts';
import { record, shuffle } from './store.ts';
import { askChoices, askTyped, autoNext, cancelNext } from './ui.ts';

export type Level = 'easy' | 'normal' | 'hard';
export interface Stage { board: Board; question: HTMLElement; sub: HTMLElement; answer: HTMLElement }
/** `verdict` replaces "Right" or "Not this time". `after` settles once the board has finished showing the answer. */
export type Done = (ok: boolean, end?: { verdict?: string; after?: Promise<boolean> }) => void;

/** Stops whatever the last question left running. */
export function reset(s: Stage) {
  cancelNext();
  s.board.stop();
  s.board.onMove = undefined;
  s.board.vision(false);
  s.board.onStep = undefined;
}
export const sideName = (c: Color) => (c === 'white' ? 'White' : 'Black');

export function askMate(s: Stage, pattern: Pattern, pos: Position, level: Level, done: Done) {
  reset(s);
  const hard = level === 'hard';
  const line = pos.line.split(' ').map(uci);
  const chess = new Chess(pos.fen);
  const mater = turn(chess);
  const like = [pattern, ...patterns.filter((p) => pattern.like?.includes(p.id))];

  if (!hard) for (const m of line) chess.move(m);
  s.board.show(chess, { orientation: mater });
  s.question.textContent = hard ? 'Name the mate that is coming' : 'Name this checkmate';
  s.sub.textContent = hard ? `${sideName(mater)} to play. Mate in ${(line.length + 1) / 2}.` : `${sideName(mater)} has just given mate.`;

  const answered = (ok: boolean) => {
    record(`mate:${pattern.id}`, ok);
    s.board.flash(ok ? 'right' : 'wrong');
    if (!hard) return done(ok);
    const c = new Chess(pos.fen);
    s.board.show(c, { orientation: mater, lastMove: null });
    done(ok, { after: s.board.play(c, line, autoNext() ? 400 : 900) });
  };
  if (level === 'easy') {
    const wrong = shuffle(patterns.filter((p) => !like.includes(p))).slice(0, 3);
    askChoices(s.answer, shuffle([pattern, ...wrong]).map((p) => p.name), pattern.name, answered);
  } else {
    const names = like.flatMap((p) => [p.name, ...p.aka]);
    askTyped(s.answer, 'Type its name', (t) => gradeMate(t, names), () => 'Not that one. Keep trying.', answered);
  }
}

/** One try at a move given in notation. */
export function playMove(s: Stage, fen: string, san: string, done: Done) {
  reset(s);
  const chess = new Chess(fen);
  const want = new Chess(fen).move(san);
  const orientation = turn(chess);
  s.question.textContent = `Play ${san}`;
  s.sub.textContent = `${sideName(orientation)} to move`;
  s.answer.replaceChildren();
  s.board.vision(true);
  s.board.show(chess, { orientation, interactive: true, lastMove: null });
  s.board.onMove = (m) => {
    s.board.onMove = undefined;
    const ok = m.from === want.from && m.to === want.to && (m.promotion ?? '') === (want.promotion ?? '');
    s.board.flash(ok ? 'right' : 'wrong');
    if (ok) { chess.move(san); s.board.show(chess, { orientation }); }
    else s.board.show(chess, { orientation, lastMove: null, shapes: [arrow(want.from, want.to)] });
    done(ok);
  };
}
