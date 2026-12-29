// Turns the CC0 lichess-org/chess-openings TSVs plus our own notes in src/content
// into src/data/openings.json. Every line is replayed, so an illegal move or a missing family fails the build.
import fs from 'node:fs';
import { Chess } from 'chess.js';

const root = new URL('..', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const epd = (c) => c.fen().split(' ').slice(0, 4).join(' ');
const errors = [];

const lines = [];
for (const f of 'abcde') {
  for (const row of read(`data-src/${f}.tsv`).trim().split('\n').slice(1)) {
    const [, name, pgn] = row.split('\t');
    const c = new Chess();
    c.loadPgn(pgn);
    lines.push([name, c.history().join(' ')]);
  }
}
const names = new Set(lines.map((l) => l[0]));
const families = new Set([...names].map((n) => n.split(':')[0]));

const ideas = {};
const essentials = [];
const groups = [];
for (const raw of read('src/content/openings.txt').split('\n')) {
  const heading = raw.match(/^# -+ (.+?) -+$/)?.[1];
  if (heading) groups.push([heading, []]);
  if (!raw.trim() || raw.startsWith('#')) continue;
  const star = raw.startsWith('* ');
  const [name, tags, idea, white, black] = raw.replace(/^\* /, '').split('|').map((s) => s.trim());
  if (!black) errors.push(`Incomplete line: ${raw.slice(0, 60)}`);
  if (ideas[name]) errors.push(`Duplicate: ${name}`);
  ideas[name] = { tags: tags.split(',').map((t) => t.trim()), idea, white, black };
  if (star) names.has(name) ? (essentials.push(name), groups.at(-1)[1].push(name)) : errors.push(`Essential not in the opening list: ${name}`);
}
// Already sorted. See fetch-popular.mjs.
const popular = Object.keys(JSON.parse(read('data-src/popular.json'))).slice(0, 8);
for (const p of popular) if (!names.has(p)) errors.push(`popular.json: not in the opening list: ${p}`);
for (const f of families) if (!ideas[f]) errors.push(`Family without an idea: ${f}`);
const unused = Object.keys(ideas).filter((n) => !names.has(n) && !families.has(n));

const notes = {};
let path = [];
for (const [i, raw] of read('src/content/moves.txt').split('\n').entries()) {
  if (!raw.trim() || raw.startsWith('#')) continue;
  const [, ply, san, why] = raw.match(/^(\d+) (\S+) \| (.+)$/) ?? [];
  if (!why) { errors.push(`moves.txt:${i + 1} can't be read: ${raw}`); continue; }
  path = [...path.slice(0, ply - 1), san];
  if (path.length !== +ply) { errors.push(`moves.txt:${i + 1} skips a ply: ${raw}`); continue; }
  const c = new Chess();
  try { for (const m of path) c.move(m); } catch { errors.push(`moves.txt:${i + 1} illegal: ${path.join(' ')}`); continue; }
  const key = `${epd(c)} ${san}`;
  notes[key] ??= why;
}

const deep = [];
for (const raw of read('src/content/lines.txt').split('\n')) {
  if (!raw.trim() || raw.startsWith('#')) continue;
  const [name, sans = ''] = raw.split('|').map((s) => s.trim());
  if (!names.has(name)) errors.push(`lines.txt: not in the opening list: ${name}`);
  if (!lines.some((l) => l[0] === name && `${sans} `.startsWith(`${l[1]} `))) errors.push(`lines.txt: the moves don't start with ${name}`);
  const c = new Chess();
  try { for (const m of sans.split(' ')) { c.move(m); if (!notes[`${epd(c)} ${m}`]) errors.push(`lines.txt: no reason in moves.txt for ${c.history().join(' ')}`); } } catch { errors.push(`lines.txt: illegal: ${sans}`); }
  deep.push([name, sans]);
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
/** Each row starts with how many words it shares with the row above, then has the rest. openings.ts puts them back together. */
const pack = (rows) => {
  let last = [];
  return rows.map((row) => {
    const words = row.split(' ');
    let same = 0;
    while (same < 35 && same < last.length && last[same] === words[same]) same++;
    last = words;
    return same.toString(36) + words.slice(same).join(' ');
  }).join('\n');
};
fs.writeFileSync(new URL('src/data/openings.json', root), JSON.stringify({ lines: [pack(lines.map((l) => l[0])), pack(lines.map((l) => l[1]))], ideas, essentials, notes, deep, groups, popular }));

let covered = 0, total = 0;
for (const name of essentials) {
  const l = lines.filter((x) => x[0] === name).sort((a, b) => a[1].length - b[1].length)[0];
  const c = new Chess();
  for (const m of l[1].split(' ')) { c.move(m); total++; if (notes[`${epd(c)} ${m}`]) covered++; else console.log('  no note:', name, '→', c.history().join(' ')); }
}
console.log(`${lines.length} lines, ${names.size} names, ${families.size} families, ${Object.keys(ideas).length} idea cards, ${Object.keys(notes).length} move notes, ${deep.length} longer lines`);
console.log(`Essentials: ${essentials.length}; ${covered}/${total} of their moves have a written reason`);
if (unused.length) console.log('Idea cards matching nothing:', unused.join(', '));
