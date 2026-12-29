// The opening book. No page code in here, so tests and the daily challenge can use it too.
import data from '../data/openings.json';

export interface Idea { tags: string[]; idea: string; white: string; black: string }
const { lines: packed, ideas, essentials, notes, deep, groups, popular } = data as unknown as
  { lines: [names: string, sans: string]; ideas: Record<string, Idea>; essentials: string[]; notes: Record<string, string>; deep: [name: string, sans: string][]; groups: [title: string, names: string[]][]; popular: string[] };

/** Each row starts with how many words it shares with the row above. See build-openings.mjs. */
function unpack(text: string): string[] {
  let last: string[] = [];
  return text.split('\n').map((row) => {
    const same = parseInt(row[0], 36);
    last = row.length > 1 ? [...last.slice(0, same), ...row.slice(1).split(' ')] : last.slice(0, same);
    return last.join(' ');
  });
}
const sansOf = unpack(packed[1]);
const lines = unpack(packed[0]).map((name, i): [name: string, sans: string] => [name, sansOf[i]]);

/** Every way to reach each named opening, shortest first. */
const byName = new Map<string, string[][]>();
for (const [name, sans] of lines) byName.set(name, [...(byName.get(name) ?? []), sans.split(' ')]);
for (const v of byName.values()) v.sort((a, b) => a.length - b.length);

const names = [...byName.keys()];
const families = [...new Set(names.map((n) => n.split(':')[0]))];
const scopes: Record<string, string[]> = { essentials, main: names.filter((n) => !n.includes(',')), all: names };

/** The closest written idea: the opening's own, or else its parent's. */
export function ideaFor(name: string): [about: string, idea: Idea] {
  let n = name;
  while (!ideas[n] && n.includes(',')) n = n.slice(0, n.lastIndexOf(','));
  if (!ideas[n]) n = name.split(':')[0];
  return [n, ideas[n]];
}

export interface Branch { name: string; sans: string[] }
const nameAt = new Map(lines.map(([name, sans]) => [sans, name]));
/** The most exact name for a game that starts like this. */
export function nameOf(sans: string[]): string | undefined {
  for (let n = sans.length; n; n--) { const name = nameAt.get(sans.slice(0, n).join(' ')); if (name) return name; }
}
/** The named openings that come next, the ones that lead to most others first. */
export function branches(name: string): Branch[] {
  const found = new Map<string, { sans: string[]; size: number }>();
  for (const mine of byName.get(name)!) {
    const start = `${mine.join(' ')} `;
    for (const [, line] of lines) {
      if (!line.startsWith(start)) continue;
      const sans = line.split(' ');
      // Walk on from here to the first opening with another name.
      for (let n = mine.length + 1; n <= sans.length; n++) {
        const upTo = sans.slice(0, n), next = nameAt.get(upTo.join(' '));
        if (!next || next === name) continue;
        const f = found.get(next);
        if (!f) found.set(next, { sans: upTo, size: 1 });
        else { f.size++; if (n < f.sans.length) f.sans = upTo; }
        break;
      }
    }
  }
  return [...found].sort((a, b) => b[1].size - a[1].size).map(([next, { sans }]) => ({ name: next, sans }));
}
/** The longer main lines that pass through an opening. */
export const mainLines = (name: string): Branch[] =>
  deep.filter(([, sans]) => byName.get(name)!.some((v) => `${sans} `.startsWith(`${v.join(' ')} `))).map(([n, sans]) => ({ name: n, sans: sans.split(' ') }));

export { byName, essentials, families, groups, lines, popular, names, notes, scopes };
