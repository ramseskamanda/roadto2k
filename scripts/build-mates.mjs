// Builds src/data/patterns.json and mates.json. Every position is replayed and must end in checkmate.
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { patterns, positions } from '../src/content/mates.mjs';

const root = new URL('..', import.meta.url);
const PER_PATTERN = 32;
const out = [];

const add = (p, fen, uci, extra = {}) => {
  const c = new Chess(fen);
  for (const m of uci) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  if (!c.isCheckmate()) throw new Error(`${p}: ${fen} ${uci.join(' ')} is not mate`);
  out.push({ p, fen, line: uci.join(' '), ...extra });
};

const mirrorSq = (m) => m.replace(/[a-h]/g, (f, i) => (i === 4 ? f : 'hgfedcba'['abcdefgh'.indexOf(f)]));
const swapSq = (m) => m.replace(/[1-8]/g, (r) => 9 - r);
const mirrorFen = (fen) => { const [b, ...r] = fen.split(' '); return [b.split('/').map((x) => [...x].reverse().join('')).join('/'), ...r].join(' '); };
const swapFen = (fen) => {
  const [b, t, , , h, n] = fen.split(' ');
  const flip = b.split('/').reverse().join('/').replace(/[a-z]/gi, (x) => (x === x.toLowerCase() ? x.toUpperCase() : x.toLowerCase()));
  return [flip, t === 'w' ? 'b' : 'w', '-', '-', h, n].join(' ');
};

for (const { p, fen, line, solution, variants } of positions) {
  const c = new Chess(fen);
  const moves = line.split(' ');
  const lead = moves.length - (solution ?? moves.length);
  for (const m of moves.slice(0, lead)) c.move(m);
  const start = c.fen();
  const uci = moves.slice(lead).map((m) => c.move(m).lan);
  add(p, start, uci);
  if (variants) {
    add(p, mirrorFen(start), uci.map(mirrorSq));
    add(p, swapFen(start), uci.map(swapSq));
    add(p, mirrorFen(swapFen(start)), uci.map(swapSq).map(mirrorSq));
  }
}

const puzzles = JSON.parse(fs.readFileSync(new URL('data-src/mate-puzzles.json', root), 'utf8'));
for (const { id, theme } of patterns.filter((p) => p.theme)) {
  const mine = puzzles.filter((x) => x.theme === theme);
  const long = mine.filter((x) => x.line.split(' ').length > 1);
  for (const x of [...long, ...mine.filter((y) => !long.includes(y))].slice(0, PER_PATTERN)) add(id, x.fen, x.line.split(' '), { id: x.id });
}

fs.writeFileSync(new URL('src/data/patterns.json', root), JSON.stringify(patterns.map(({ theme, ...p }) => p)));
fs.writeFileSync(new URL('src/data/mates.json', root), JSON.stringify(out));
const hard = out.filter((x) => x.line.includes(' '));
console.log(`${patterns.length} patterns, ${out.length} positions, ${hard.length} usable in hard mode`);
console.log('No hard positions:', patterns.filter((p) => !hard.some((x) => x.p === p.id)).map((p) => p.name).join(', '));
