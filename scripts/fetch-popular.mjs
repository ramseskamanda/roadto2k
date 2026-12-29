// Counts how many master games reached each main opening, for the "popular" section in Learn.
// Asks the Lichess masters database once per opening, so it isn't part of `bun run data`. Run it only when the essentials change.
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { byName, essentials } from '../src/lib/openings.ts';

const counts = {};
for (const name of essentials.filter((n) => !n.includes(':'))) {
  const c = new Chess();
  for (const m of byName.get(name)[0]) c.move(m);
  const r = await fetch(`https://explorer.lichess.ovh/masters?topGames=0&moves=0&fen=${encodeURIComponent(c.fen())}`);
  if (!r.ok) throw new Error(`${name}: the masters database answered with error ${r.status}`);
  const { white, draws, black } = await r.json();
  counts[name] = white + draws + black;
  await new Promise((done) => setTimeout(done, 350));
}
const sorted = Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]));
fs.writeFileSync(new URL('../data-src/popular.json', import.meta.url), `${JSON.stringify(sorted, null, 1)}\n`);
console.log(Object.entries(sorted).slice(0, 14).map(([n, k]) => `${n} ${k}`).join('\n'));
