import { expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import { Chess, type Square } from 'chess.js';
import { endings, type Ending } from '../src/content/endings.ts';
import { NAMES } from '../src/content/ending-names.ts';
import { keys, outcome, start, ways } from '../src/lib/endgames.ts';
import { hits, near, sq, wins } from './kpk.ts';

/** Every position of an example, with the move that led there. */
const replay = (e: Ending) => {
  const c = new Chess(e.fen);
  return e.line.flatMap(([move, rule, , reply]) => {
    const before = c.fen(), m = c.move(move), after = c.fen(), r = reply ? c.move(reply) : undefined;
    return [{ rule, before, move: m, after, reply: r }];
  });
};
const king = (fen: string) => new Chess(fen).findPiece({ type: 'k', color: 'b' })[0];
const by = (a: string, b: string) => [b.charCodeAt(0) - a.charCodeAt(0), +b[1] - +a[1]];
const knightly = (a: string, b: string) => { const [x, y] = by(a, b).map(Math.abs); return x * y === 2; };
const named = (id: string) => endings.find((e) => e.id === id)!;
/** Everywhere Black's king could walk to if White stood still. */
const pen = (fen: string) => {
  const seen = new Set([king(fen)]);
  for (const s of seen) { const c = new Chess(fen); c.remove(king(fen)); c.put({ type: 'k', color: 'b' }, s); for (const t of ways(c)) seen.add(t); }
  return [...seen].sort();
};

const play = (e: Ending) => { const c = new Chess(e.fen); for (const [move, , , reply] of e.line) { c.move(move); if (reply) c.move(reply); } return c; };
/** Is king and pawn against king won for White here? */
const won = (c: Chess) => { const at = (type: 'k' | 'p', color: 'w' | 'b') => sq(c.findPiece({ type, color })[0]); return wins(at('k', 'w'), at('p', 'w'), at('k', 'b'), c.turn() === 'w'); };
/** The moves that keep the result: a win for White, a draw for Black. */
const keeps = (fen: string) => new Chess(fen).moves().filter((m) => { const c = new Chess(fen), white = c.turn() === 'w'; c.move(m);
  // Promoted, or the pawn was taken.
  if (!c.findPiece({ type: 'p', color: 'w' }).length) return white ? !!outcome(c, 'promote')?.won : true;
  return c.isStalemate() ? !white : won(c) === white;
});

test('every example is legal, explained and gets there', () => {
  expect(endings.map((e) => e.id).sort()).toEqual((Object.keys(NAMES) as never[]).sort());
  const ends = { mate: 'Checkmate', promote: 'A new queen', stop: 'Pawn taken', hold: 'Draw by stalemate' };
  for (const e of endings) {
    const steps = replay(e), end = outcome(play(e), e.goal);
    expect(new Chess(e.fen).turn()).toBe(e.you ? 'b' : 'w');
    // The checks in the Philidor position never end. The rest reach their goal, and not before the last move.
    if (e.id === 'philidor') expect(end).toBeNull(); else { expect(end?.won).toBe(true); expect(end?.title).toStartWith(ends[e.goal]); }
    e.line.forEach(([move, rule, why, reply], i) => {
      expect(steps[i].move.san).toBe(move);
      expect(steps[i].reply?.san).toBe(reply);
      expect(e.rules[rule - 1]).toBeDefined();
      expect(why.length).toBeGreaterThan(3);
    });
    expect(e.line.length).toBeLessThan(50);
  }
});

test('the queen really copies the king, and stops where the text says', () => {
  const steps = replay(named('queen'));
  steps.forEach((s, i) => {
    if (s.rule > 2) return;
    expect(knightly(s.move.to, king(s.after))).toBe(true);
    if (s.rule === 2) expect(by(s.move.from, s.move.to)).toEqual(by(steps[i - 1].reply!.from, steps[i - 1].reply!.to));
  });
  const stop = steps.find((s) => s.rule === 3)!;
  expect(pen(stop.before)).toEqual(['a1', 'b1']);
  const copied = new Chess(stop.before);
  copied.move('Qc2');
  expect(copied.isStalemate()).toBe(true);
  // With the king in a corner, both squares a knight's move away are stalemate.
  for (const fen of ['7K/8/8/8/8/8/2Q5/k7 b - - 0 1', '7K/8/8/8/8/1Q6/8/k7 b - - 0 1']) expect(new Chess(fen).isStalemate()).toBe(true);
});

test('the rook example does what each rule says', () => {
  for (const s of replay(named('rook'))) {
    const mine = new Chess(s.after).findPiece({ type: 'k', color: 'w' })[0], enemy = king(s.after), [x, y] = by(mine, enemy);
    if (s.move.piece === 'r' && !s.move.san.includes('+') && !s.move.san.includes('#')) expect(+s.move.to[1]).toBe(+enemy[1] - 1);
    if (/[+#]/.test(s.move.san)) expect([x, y]).toEqual([0, 2]);
    if (s.rule === 5) expect(knightly(mine, enemy)).toBe(true);
    // Never leaves the rook where the king can take it.
    expect(new Chess(s.after).moves({ verbose: true }).some((m) => m.captured)).toBe(false);
  }
});

test('the bishops wall in what the text says', () => {
  const steps = replay(named('bishops'));
  expect(pen(steps[0].after)).toEqual(['b8', 'c7', 'c8', 'd7', 'd8', 'e8']);
  for (const s of steps) expect(new Chess(s.after).isStalemate()).toBe(false);
});

test('practice positions are fair', () => {
  for (const e of endings) for (let i = 0; i < 1000; i++) {
    const c = new Chess(start(e)), enemy = king(c.fen());
    if (!e.pieces) {
      expect(c.turn()).toBe(e.you ? 'b' : 'w');
      expect(c.isGameOver() || c.inCheck()).toBe(false);
      expect(e.starts!.length).toBeGreaterThan(13);
      continue;
    }
    expect(c.turn()).toBe('w');
    expect(c.isGameOver()).toBe(false);
    expect(c.isAttacked(enemy, 'w')).toBe(false);
    const mine = c.board().flat().filter((p) => p?.color === 'w');
    expect(mine.map((p) => p!.type).sort()).toEqual([...e.pieces!, 'k'].sort() as never);
    for (const p of mine) expect(Math.max(...by(p!.square, enemy).map(Math.abs))).toBeGreaterThan(1);
    if (e.id === 'bishops') expect(new Set(mine.filter((p) => p!.type === 'b').map((p) => c.squareColor(p!.square as Square))).size).toBe(2);
  }
});

test('bishop and knight: the W, the corner and the squares it names', () => {
  const e = named('knight'), steps = replay(e), last = new Chess(steps.at(-1)!.after);
  expect(['f7', ...steps.filter((s) => s.rule === 2).map((s) => s.move.to)]).toEqual(['f7', 'e5', 'd7', 'c5', 'b7']);
  expect(last.squareColor(king(last.fen()))).toBe(last.squareColor(last.findPiece({ type: 'b', color: 'w' })[0]));
  const only = (i: number, squares: string[]) => expect(ways(new Chess(steps[i].after)).sort()).toEqual(squares as never);
  for (const [i, s] of [[8, 'd8'], [12, 'b8'], [14, 'b8'], [15, 'a8'], [17, 'a8']] as const) { only(i, [s]); expect(e.line[i][3]).toBe(`K${s}`); }
});

test('king and pawn: the rules and the "only move" claims are exactly true', () => {
  // From a key square the pawn always gets through, whoever's turn it is.
  for (let pawn = 8; pawn < 32; pawn++) if (pawn % 8 % 7) for (const key of [15, 16, 17]) for (let enemy = 0; enemy < 64; enemy++) {
    if (enemy === pawn || near(enemy, pawn + key)) continue;
    if (!hits(pawn, enemy)) expect(wins(pawn + key, pawn, enemy, true)).toBe(true);
    if (!near(enemy, pawn)) expect(wins(pawn + key, pawn, enemy, false)).toBe(true);
  }
  for (const id of ['pawn', 'stop']) for (const s of replay(named(id))) expect(keeps(s.before)).toContain(s.move.san);
  const claims = [...named('pawn').line.map((l, i) => [l, replay(named('pawn'))[i]] as const), ...named('stop').line.map((l, i) => [l, replay(named('stop'))[i]] as const)].filter(([l]) => /No other move|only winning|Every other move|you would lose/.test(l[2]));
  expect(claims.length).toBe(4);
  for (const [l, s] of claims) expect(keeps(s.before)).toEqual([l[0]]);
  for (const f of ['pawn', 'stop'] as const) for (const board of named(f).starts!) expect(won(new Chess(`${board} ${f === 'pawn' ? 'w' : 'b'} - - 0 1`))).toBe(f === 'pawn');
  expect(keys(new Chess(named('pawn').fen))).toEqual(['c4', 'd4', 'e4']);
  // The trap: with a pawn on the edge and the enemy king in the corner, it is a draw.
  expect(won(new Chess('k7/8/1K6/P7/8/8/8/8 w - - 0 1'))).toBe(false);
});

test('the rook examples do what each rule says', () => {
  const bridge = replay(named('lucena')), block = bridge.find((s) => s.rule === 4)!;
  expect(bridge.find((s) => s.rule === 2)!.move.to[1]).toBe('4');
  expect(new Chess(block.before).inCheck()).toBe(true);
  expect(new Chess(block.after).isAttacked(block.move.to, 'w')).toBe(true);
  const hold = replay(named('philidor'));
  for (const s of hold) { if (s.rule === 3) expect(s.move.to[1]).toBe('6'); if (s.rule === 4) expect(s.move.to[1]).toBe('1'); if (s.rule === 5) expect(s.move.san).toEndWith('+'); }
  const threat = new Chess(hold[3].before.replace(' b ', ' w '));
  threat.move('Ra8');
  expect(threat.isCheckmate()).toBe(true);
});

test('the other goals end when they should', () => {
  const at = (fen: string, goal: Ending['goal'], move?: string, cp?: number) => { const c = new Chess(fen); if (move) c.move(move); return outcome(c, goal, cp); };
  expect(at('8/3P4/1K6/8/8/6k1/8/8 w - - 0 1', 'promote', 'd8=Q')).toEqual({ won: true, title: 'A new queen in 1 move' });
  expect(at('8/3P4/1K6/8/8/6k1/8/8 w - - 0 1', 'promote', 'd8=R')?.title).toBe('A new rook in 1 move');
  // A queen that can be taken, or that gives stalemate, is no win.
  expect(at('4k3/1K1P4/8/8/8/8/8/8 w - - 0 1', 'promote', 'd8=Q+')).toBeNull();
  expect(at('8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 'promote', 'c8=Q')).toEqual({ won: false, title: 'Draw by stalemate' });
  expect(at('8/8/8/8/8/8/2kp3Q/6K1 w - - 0 1', 'stop', 'Qxd2+')).toBeNull();
  expect(at('8/8/8/8/8/3K4/3p3Q/4k3 w - - 0 1', 'stop', 'Qxd2+')).toEqual({ won: true, title: 'Pawn taken in 1 move' });
  // Stockfish's score decides whether the result is still there.
  expect(at(named('pawn').fen, 'promote', undefined, 0)).toEqual({ won: false, title: 'The win is gone' });
  expect(at(named('pawn').fen, 'promote', undefined, 700)).toBeNull();
  expect(at(named('stop').fen, 'hold', undefined, 0)).toBeNull();
  expect(at(named('stop').fen, 'hold', undefined, 700)).toEqual({ won: false, title: 'The draw is gone' });
  const c = new Chess('4k3/8/r7/8/4P3/4K3/8/7R b - - 0 1');
  // Twenty different moves, so that repetition doesn't end it first.
  for (let i = 0; i < 20; i++) { const m = c.moves().find((x) => { const d = new Chess(c.fen()); d.move(x); return /^R[a-h][56]$/.test(x) && !d.moves({ verbose: true }).some((y) => y.captured) && !c.history().slice(-6).includes(x); }) ?? c.moves({ piece: 'k' })[i % 2]; c.move(m); c.move(c.moves({ piece: 'r' })[i % 5]); if (outcome(c, 'hold')) return; if (i < 19) expect(outcome(c, 'hold', 0)).toBeNull(); }
  expect(outcome(c, 'hold', 0)).toEqual({ won: true, title: 'Held for 20 moves' });
});

test('knows when it is over', () => {
  const at = (fen: string, ...moves: string[]) => { const c = new Chess(fen); for (const m of moves) c.move(m); return outcome(c); };
  expect(at(named('queen').fen)).toBeNull();
  expect(at(named('queen').fen, ...named('queen').line.flatMap(([m, , , r]) => (r ? [m, r] : [m])))).toEqual({ won: true, title: 'Checkmate in 11 moves' });
  expect(at('8/8/8/8/8/3Q4/4K3/k7 w - - 0 1', 'Qc2')).toEqual({ won: false, title: 'Draw by stalemate' });
  expect(at('8/8/8/8/8/2k5/1R6/7K b - - 0 1', 'Kxb2')?.title).toBe('Draw, not enough pieces left');
  expect(at('8/8/8/3k4/8/8/8/R3K3 w - - 99 60', 'Ra2')?.title).toBe('Draw, 50 moves are up');
});

/** Stockfish's scores for these positions, from White's side. */
const scores = (fens: string[]) => new Promise<number[]>((resolve) => {
  const engine = new URL('../public/engine/stockfish-19-lite-single.js', import.meta.url).pathname;
  const p = spawn(process.execPath, [engine], { stdio: ['pipe', 'pipe', 'ignore'] }), out: number[] = [];
  let buf = '', last = 0;
  const next = () => p.stdin.write(`position fen ${fens[out.length]}\ngo depth 12\n`);
  p.stdout.on('data', (d) => {
    buf += d;
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const l of lines) {
      const m = l.match(/score (mate|cp) (-?\d+)/);
      if (m) last = (m[1] === 'mate' ? 10000 * Math.sign(+m[2]) : +m[2]) * (fens[out.length].includes(' w ') ? 1 : -1);
      if (l.startsWith('bestmove')) { out.push(last); if (out.length === fens.length) { p.kill(); resolve(out); } else next(); }
    }
  });
  next();
});

// One at a time per ending, so that they can run next to each other.
for (const e of endings) test.concurrent(`Stockfish agrees: ${e.id}`, async () => {
  const from = e.starts?.map((b) => `${b} ${e.you ? 'b' : 'w'} - - 0 1`) ?? Array.from({ length: 5 }, () => start(e));
  for (const s of await scores([...replay(e).map((x) => x.before), ...from])) {
    // Practice relies on the score for all but the mates, where two minor pieces score lower though they always win.
    e.goal === 'hold' ? expect(Math.abs(s)).toBeLessThan(150) : expect(s).toBeGreaterThan(e.goal === 'mate' ? 150 : 290);
  }
}, 30_000);
