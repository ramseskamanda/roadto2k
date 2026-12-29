import { expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import { Chess, type Square } from 'chess.js';
import { endings, type Ending } from '../src/content/endings.ts';
import { outcome, start, ways } from '../src/lib/endgames.ts';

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

test('every example is legal, explained and ends in mate', () => {
  for (const e of endings) {
    const steps = replay(e);
    expect(new Chess(steps.at(-1)!.after).isCheckmate()).toBe(true);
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
  for (const e of endings) for (let i = 0; i < 1500; i++) {
    const c = new Chess(start(e)), enemy = king(c.fen());
    expect(c.turn()).toBe('w');
    expect(c.isGameOver()).toBe(false);
    expect(c.isAttacked(enemy, 'w')).toBe(false);
    const mine = c.board().flat().filter((p) => p?.color === 'w');
    expect(mine.map((p) => p!.type).sort()).toEqual([...e.pieces, 'k'].sort() as never);
    for (const p of mine) expect(Math.max(...by(p!.square, enemy).map(Math.abs))).toBeGreaterThan(1);
    if (e.id === 'bishops') expect(new Set(mine.filter((p) => p!.type === 'b').map((p) => c.squareColor(p!.square as Square))).size).toBe(2);
  }
});

test('knows when it is over', () => {
  const at = (fen: string, ...moves: string[]) => { const c = new Chess(fen); for (const m of moves) c.move(m); return outcome(c); };
  expect(at(named('queen').fen)).toBeNull();
  expect(at(named('queen').fen, ...named('queen').line.flatMap(([m, , , r]) => (r ? [m, r] : [m])))).toEqual({ won: true, title: 'Checkmate in 11 moves' });
  expect(at('8/8/8/8/8/3Q4/4K3/k7 w - - 0 1', 'Qc2')).toEqual({ won: false, title: 'Draw by stalemate' });
  expect(at('8/8/8/8/8/2k5/1R6/7K b - - 0 1', 'Kxb2')?.title).toBe('Draw, not enough pieces left');
  expect(at('8/8/8/3k4/8/8/8/R3K3 w - - 99 60', 'Ra2')?.title).toBe('Draw, 50 moves are up');
});

test('Stockfish agrees every example is winning all the way', async () => {
  const engine = new URL('../public/engine/stockfish-19-lite-single.js', import.meta.url).pathname;
  const check = (e: Ending) => new Promise<number[]>((resolve) => {
    const p = spawn(process.execPath, [engine], { stdio: ['pipe', 'pipe', 'ignore'] }), fens = replay(e).map((s) => s.before), out: number[] = [];
    let buf = '', last = 0;
    const next = () => p.stdin.write(`position fen ${fens[out.length]}\ngo depth 12\n`);
    p.stdout.on('data', (d) => {
      buf += d;
      const lines = buf.split('\n');
      buf = lines.pop()!;
      for (const l of lines) {
        const m = l.match(/score (mate|cp) (-?\d+)/);
        if (m) last = m[1] === 'mate' ? 10000 * Math.sign(+m[2]) : +m[2];
        if (l.startsWith('bestmove')) { out.push(last); if (out.length === fens.length) { p.kill(); resolve(out); } else next(); }
      }
    });
    next();
  });
  for (const scores of await Promise.all(endings.map(check))) for (const s of scores) expect(s).toBeGreaterThan(300);
}, 30_000);
