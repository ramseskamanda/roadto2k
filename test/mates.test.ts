// Asks Stockfish whether each hand-made hard-mode position really is a forced mate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { Chess } from 'chess.js';

const data = JSON.parse(fs.readFileSync(new URL('../src/data/mates.json', import.meta.url), 'utf8'));
const engine = new URL('../public/engine/stockfish-19-lite-single.js', import.meta.url).pathname;

function mateIn(items: { fen: string; line: string }[]): Promise<(number | null)[]> {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [engine], { stdio: ['pipe', 'pipe', 'ignore'] });
    const out: (number | null)[] = [];
    let last: number | null = null, buf = '';
    const next = () => p.stdin.write(`position fen ${items[out.length].fen}\ngo depth 16 searchmoves ${items[out.length].line.split(' ')[0]}\n`);
    p.stdout.on('data', (d) => {
      buf += d;
      const lines = buf.split('\n');
      buf = lines.pop()!;
      for (const l of lines) {
        const m = l.match(/score (mate|cp) (-?\d+)/);
        if (m) last = m[1] === 'mate' ? +m[2] : null;
        if (l.startsWith('bestmove')) {
          out.push(last); last = null;
          if (out.length === items.length) { p.kill(); resolve(out); } else next();
        }
      }
    });
    next();
  });
}

test('every pattern has positions and every line ends in mate', () => {
  assert.equal(data.patterns.length, 30);
  for (const p of data.patterns) assert.ok(data.positions.some((x: any) => x.p === p.id), p.name);
  for (const x of data.positions) {
    const c = new Chess(x.fen);
    for (const m of x.line.split(' ')) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    assert.ok(c.isCheckmate(), x.fen);
  }
});

test('hand-made hard positions are forced mates', { timeout: 60_000 }, async () => {
  const own = data.positions.filter((x: any) => !x.id && x.line.includes(' '));
  const got = await mateIn(own);
  own.forEach((x: any, i: number) => {
    const n = (x.line.split(' ').length + 1) / 2;
    assert.ok(got[i] !== null && got[i]! > 0 && got[i]! <= n + 1, `${x.p}: expected mate in about ${n}, engine says ${got[i]} for ${x.fen}`);
  });
});
