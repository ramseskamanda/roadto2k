import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gradeOpening, gradeMate } from '../src/lib/match.ts';

const { lines } = JSON.parse(fs.readFileSync(new URL('../src/data/openings.json', import.meta.url), 'utf8'));
const names: string[] = [...new Set<string>(lines.map((l: string[]) => l[0]))];
const families = [...new Set(names.map((n) => n.split(':')[0]))];
const mates = JSON.parse(fs.readFileSync(new URL('../src/data/mates.json', import.meta.url), 'utf8')).patterns;

test('every opening accepts its own full name', () => {
  const bad = names.filter((n) => gradeOpening(n, n, families).grade !== 'right');
  assert.deepEqual(bad, []);
});

test('sensible short answers, typos and nicknames are accepted', () => {
  const ok: [string, string][] = [
    ['najdorf', 'Sicilian Defense: Najdorf Variation'], ['sicilian najdorf', 'Sicilian Defense: Najdorf Variation'], ['Sicilian Defence Najdorff', 'Sicilian Defense: Najdorf Variation'],
    ['spanish', 'Ruy Lopez'], ['ruy lopez', 'Ruy Lopez'], ['berlin', 'Ruy Lopez: Berlin Defense'], ['petroff', "Petrov's Defense"], ['caro kann', 'Caro-Kann Defense'], ['caro', 'Caro-Kann Defense'],
    ['qgd', "Queen's Gambit Declined"], ['queens gambit', "Queen's Gambit"], ['kid', "King's Indian Defense"], ['kings indian attack', "King's Indian Attack"],
    ['grunfeld', 'Grünfeld Defense'], ['reti', 'Réti Opening'], ['rossolimo', 'Sicilian Defense: Nyezhmetdinov-Rossolimo Attack'], ['french exchange', 'French Defense: Exchange Variation'],
    ['benko', 'Benko Gambit'], ['london', "Queen's Pawn Game: London System"], ['fried liver', 'Italian Game: Two Knights Defense, Fried Liver Attack'], ['2 knights', 'Italian Game: Two Knights Defense'],
    ['russian game', "Petrov's Defense"], ['spanish exchange', 'Ruy Lopez: Exchange Variation'], ['four knights spanish', 'Four Knights Game: Spanish Variation'],
    ['semi slav', 'Semi-Slav Defense'], ['smith morra accepted', 'Sicilian Defense: Smith-Morra Gambit Accepted'],
  ];
  for (const [typed, name] of ok) assert.equal(gradeOpening(typed, name, families).grade, 'right', `${typed} → ${name}`);
});

test('near misses are not accepted', () => {
  const no: [string, string, string][] = [
    ['sicilian', 'Sicilian Defense: Najdorf Variation', 'close'], ['sicilian dragon', 'Sicilian Defense: Najdorf Variation', 'close'], ['dragon', 'Sicilian Defense: Najdorf Variation', 'wrong'],
    ['queens gambit accepted', "Queen's Gambit Declined", 'wrong'], ['queens gambit', "Queen's Gambit Declined", 'close'], ['kings gambit', "King's Gambit Accepted", 'close'], ['kings indian defense', "King's Indian Attack", 'wrong'],
    ['kings indian attack', "King's Indian Defense", 'wrong'], ['kings indian', "King's Indian Attack", 'wrong'], ['french', 'Sicilian Defense: French Variation', 'wrong'],
    ['slav', 'Semi-Slav Defense', 'wrong'], ['semi slav', 'Slav Defense', 'wrong'], ['exchange', 'French Defense: Exchange Variation', 'wrong'], ['benoni', 'Benko Gambit', 'wrong'],
    ['indian', "King's Indian Defense", 'wrong'], ['vienna', 'Italian Game', 'wrong'], ['', 'Ruy Lopez', 'wrong'], ['queens indian', "King's Indian Defense", 'wrong'],
  ];
  for (const [typed, name, want] of no) assert.equal(gradeOpening(typed, name, families).grade, want, `${typed} → ${name}`);
});

test('mates: own names, aliases and typos work, and no name matches another pattern', () => {
  for (const p of mates) {
    const all = [p.name, ...p.aka];
    for (const n of all) assert.equal(gradeMate(n, all).grade, 'right', n);
    for (const q of mates) if (q !== p) assert.equal(gradeMate(p.name, [q.name, ...q.aka]).grade, 'wrong', `${p.name} vs ${q.name}`);
  }
  assert.equal(gradeMate('anastasia', ["Anastasia's Mate"]).grade, 'right');
  assert.equal(gradeMate('smotherd', ['Smothered Mate']).grade, 'right');
  assert.equal(gradeMate('vukovic', ['Vuković Mate']).grade, 'right');
  assert.equal(gradeMate('mate', ['Opera Mate']).grade, 'wrong');
});
