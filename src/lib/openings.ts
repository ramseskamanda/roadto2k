// The opening book. No page code in here, so tests and the daily challenge can use it too.
import data from '../data/openings.json';

export interface Idea { tags: string[]; idea: string; white: string; black: string }
type Line = [name: string, eco: string, sans: string];
const { lines, ideas, essentials, notes } = data as unknown as
  { lines: Line[]; ideas: Record<string, Idea>; essentials: string[]; notes: Record<string, string> };

/** Every way to reach each named opening, shortest first. */
const byName = new Map<string, string[][]>();
for (const [name, , sans] of lines) byName.set(name, [...(byName.get(name) ?? []), sans.split(' ')]);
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
export { byName, essentials, families, names, notes, scopes };
