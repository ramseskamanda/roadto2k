// The longer lines: every move explained, and none of them a mistake according to Stockfish.
import { expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { steps } from '../src/lib/explain.ts';
import { branches, byName, lines as book, mainLines, names, notes } from '../src/lib/openings.ts';

const lines = [...new Map(names.flatMap(mainLines).map((l) => [l.sans.join(' '), l])).values()];
const engine = new URL('../public/engine/stockfish-19-lite-single.js', import.meta.url).pathname;

/** The score of every position in a line, from White's side. */
function scores(sans: string[]): Promise<number[]> {
  const c = new Chess(), fens = [c.fen()];
  for (const s of sans) { c.move(s); fens.push(c.fen()); }
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [engine], { stdio: ['pipe', 'pipe', 'ignore'] });
    const out: number[] = [];
    let cp = 0, buf = '';
    const next = () => p.stdin.write(`position fen ${fens[out.length]}\ngo depth 14\n`);
    p.stdout.on('data', (d) => {
      buf += d;
      const rows = buf.split('\n');
      buf = rows.pop()!;
      for (const l of rows) {
        const m = l.match(/score (mate|cp) (-?\d+)/);
        if (m) cp = m[1] === 'cp' ? +m[2] : 9999 * Math.sign(+m[2]);
        if (!l.startsWith('bestmove')) continue;
        out.push(out.length % 2 ? -cp : cp);
        if (out.length === fens.length) { p.kill(); resolve(out); } else next();
      }
    });
    next();
  });
}

test('the longer lines are at least eight moves each and explained all the way', () => {
  expect(lines.length).toBe(4);
  for (const { name, sans } of lines) {
    expect(sans.length).toBeGreaterThanOrEqual(16);
    for (const s of steps(sans, notes)) expect(s.written, `${name}: ${s.san}`).toBe(true);
    expect(mainLines('Nimzo-Larsen Attack').map((l) => l.name)).toContain(name);
  }
});

test('Stockfish finds no mistakes in them', { timeout: 60_000 }, async () => {
  const all = await Promise.all(lines.map((l) => scores(l.sans)));
  all.forEach((cps, i) => cps.forEach((cp, n) => {
    const at = `${lines[i].name}, after ${lines[i].sans.slice(0, n).join(' ')}`;
    expect(Math.abs(cp), at).toBeLessThan(80);
    if (n) expect((n % 2 ? 1 : -1) * (cps[n - 1] - cp), at).toBeLessThan(80);
  }));
});

test('every opening leads only to openings that continue it', () => {
  expect(branches('Nimzo-Larsen Attack').map((b) => b.sans.join(' ')).sort()).toEqual(['b3 Nf6', 'b3 b5', 'b3 b6', 'b3 c5', 'b3 d5', 'b3 e5', 'b3 f5']);
  for (const name of names) {
    const starts = byName.get(name)!.map((v) => `${v.join(' ')} `);
    const next = branches(name);
    expect(new Set(next.map((b) => b.name)).size).toBe(next.length);
    for (const b of next) {
      expect(b.name).not.toBe(name);
      expect(byName.has(b.name)).toBe(true);
      expect(starts.some((s) => b.sans.join(' ').startsWith(s))).toBe(true);
    }
  }
});

test('the packed opening list gives back every line of the source files', () => {
  const rows = [...'abcde'].flatMap((f) => fs.readFileSync(new URL(`../data-src/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').slice(1)).map((r) => r.split('\t'));
  expect(book.map(([name]) => name)).toEqual(rows.map((r) => r[1]));
  expect(book.map(([, sans]) => sans)).toEqual(rows.map((r) => r[2].replace(/\d+\. ?/g, '').trim()));
});
