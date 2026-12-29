// Decides whether a typed answer names an opening or a mate. Forgiving about spelling, accents and
// filler words, strict about which variation you mean.
const FILLER = new Set(['the', 'of', 'a', 'with', 'in']);
const GENERIC = new Set(['defense', 'opening', 'game', 'variation', 'attack', 'system', 'line', 'main', 'mate', 'checkmate', 'formation']);
const SOFT = new Set(['gambit', 'countergambit']);
const PREFIX = new Set(['semi', 'anti', 'neo', 'pseudo', 'double', 'non']);
// Words shared by many openings: on their own they don't identify one.
const COMMON = new Set(['queens', 'kings', 'queen', 'king', 'two', 'three', 'four', 'knights', 'knight', 'pawn', 'pawns', 'bishop', 'bishops', 'center', 'old', 'modern',
  'closed', 'open', 'classical', 'exchange', 'advance', 'normal', 'symmetrical', 'fianchetto', 'indian', 'accepted', 'declined', 'accelerated', 'quiet', 'traditional',
  'orthodox', 'deferred', 'delayed', ...PREFIX, ...SOFT]);
const WHOLE: Record<string, string> = {
  qgd: 'queens gambit declined', qga: 'queens gambit accepted', kid: 'kings indian defense', kia: 'kings indian attack', qid: 'queens indian defense',
  nid: 'nimzo indian defense', kga: 'kings gambit accepted', kgd: 'kings gambit declined', bdg: 'blackmar diemer gambit',
};
const WORD: Record<string, string> = {
  defence: 'defense', centre: 'center', petroff: 'petrovs', petrof: 'petrovs', petrov: 'petrovs', gruenfeld: 'grunfeld', '2': 'two', '3': 'three', '4': 'four',
};
// Tried only after the literal words fail, because "Spanish" is also part of some variation names.
const NICKNAME: Record<string, string> = { spanish: 'ruy lopez', ruy: 'ruy lopez', lopez: 'ruy lopez', russian: 'petrovs' };

export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`]/g, '').replace(/counter[ -](gambit|attack)/g, 'counter$1');

export function tokens(s: string): string[] {
  const words = plain(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const out = words.flatMap((w) => (WHOLE[w] ?? WORD[w] ?? w).split(' '));
  return [...new Set(out)].filter((w) => !FILLER.has(w));
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
export function similar(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  return distance(a, b) <= (n < 4 ? 0 : n < 8 ? 1 : 2);
}

/** Each inner array is one word the answer needs; any of its alternatives will do ("Caro-Kann" → caro or kann). */
function words(part: string): string[][] {
  return plain(part).split(/[^a-z0-9-]+/).filter(Boolean).flatMap((w) => {
    const bits = w.split('-').filter(Boolean).map((b) => WORD[b] ?? b);
    return bits.some((b) => PREFIX.has(b)) ? bits.map((b) => [b]) : [bits];
  }).filter((g) => !g.every((b) => FILLER.has(b)));
}
function required(part: string): string[][] {
  const all = words(part);
  if (/^kings indian attack$/.test(plain(part))) return all;
  let need = all.filter((g) => !g.every((b) => GENERIC.has(b)));
  if (!need.length) need = all;
  if (need.some((g) => g.some((b) => !COMMON.has(b)))) need = need.filter((g) => !g.some((b) => SOFT.has(b)));
  return need;
}
const has = (group: string[], typed: string[]) => group.some((alt) => typed.some((t) => similar(t, alt)));
const met = (part: string, typed: string[]) => required(part).every((g) => has(g, typed));
const identifies = (part: string) => distinct(part) || required(part).length > 1;
const distinct = (part: string) => required(part).some((g) => g.some((b) => !COMMON.has(b) && !GENERIC.has(b)));

export type Grade = 'right' | 'close' | 'wrong';
export interface Result { grade: Grade; got?: string }

/** `families` are all opening names before the colon, so "french" isn't accepted for the Sicilian's French Variation. */
export function gradeOpening(answer: string, name: string, families: string[] = []): Result {
  const literal = tokens(answer);
  let result = gradeTokens(literal, name, families);
  if (result.grade !== 'right' && literal.some((t) => NICKNAME[t])) {
    const second = gradeTokens([...new Set(literal.flatMap((t) => (NICKNAME[t] ?? t).split(' ')))], name, families);
    if (second.grade !== 'wrong') result = second;
  }
  if (result.grade !== 'wrong') return result;
  // "Queen's Gambit" for the Queen's Gambit Declined: not enough, but on the right track.
  const parent = families.find((f) => name.startsWith(`${f} `) && gradeTokens(literal, f, families).grade === 'right');
  return parent ? { grade: 'close', got: parent } : result;
}

function gradeTokens(typed: string[], name: string, families: string[]): Result {
  if (!typed.length) return { grade: 'wrong' };
  const parts = name.split(/: |, /);
  const last = parts[parts.length - 1];
  const all = parts.flatMap(words).flat();
  const clash = (t: string) => (t === 'attack' && !all.includes('attack') && all.includes('defense')) || (t === 'defense' && !all.includes('defense') && all.includes('attack'));
  const common = !parts.some(distinct);
  const stray = typed.filter((t) => !all.some((w) => similar(t, w)) && (!GENERIC.has(t) || (common && clash(t))));
  const familyOk = met(parts[0], typed);
  const deepest = [...parts].reverse().find((p) => met(p, typed) && (p === parts[0] || identifies(p) || familyOk));

  if (stray.length) return familyOk && parts.length > 1 ? { grade: 'close', got: parts[0] } : { grade: 'wrong' };
  if (!deepest) return { grade: 'wrong' };
  if (deepest !== last) return { grade: 'close', got: deepest };
  if (parts.length > 1 && !familyOk) {
    const own = words(last).flat();
    const other = families.find((f) => f !== parts[0] && !plain(f).startsWith(plain(last)) && distinct(f) && met(f, typed) && !typed.some((t) => GENERIC.has(t) && own.includes(t) && !words(f).flat().includes(t)));
    if (other) return { grade: 'wrong' };
  }
  return { grade: 'right' };
}

export function gradeMate(answer: string, names: string[]): Result {
  const typed = tokens(answer).filter((t) => !GENERIC.has(t));
  if (!typed.length) return { grade: 'wrong' };
  const ok = names.some((n) => {
    const need = words(n).filter((g) => !g.every((b) => GENERIC.has(b)));
    return need.every((g) => has(g, typed)) && typed.every((t) => need.some((g) => has(g, [t])));
  });
  return { grade: ok ? 'right' : 'wrong' };
}
