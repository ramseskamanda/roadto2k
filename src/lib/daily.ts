// Which exercises a day has. No page code in here, so tests can use it.
import { examples, patterns, type Pattern, type Position } from './mates.ts';
import { byName, essentials } from './openings.ts';
import { sample, shuffle } from './store.ts';
import { dealMove } from './vision.ts';

export type Task =
  | { kind: 'move'; fen: string; san: string }
  | { kind: 'mate'; pattern: Pattern; pos: Position; level: 'easy' | 'normal' | 'hard' }
  | { kind: 'opening'; name: string; sans: string[]; level: 'easy' | 'normal' | 'hard' };

/** Random numbers that are the same for everyone with the same seed (mulberry32). */
function seeded(seed: string): () => number {
  let a = 0;
  for (const ch of seed) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Four moves to find, then three mates and three openings, each at easy, normal and hard. */
export function plan(day: string): Task[] {
  const rnd = seeded(day);
  const moves = Array.from({ length: 4 }, (): Task => { const { fen, move } = dealMove(rnd); return { kind: 'move', fen, san: move.san }; });

  const hardMate = sample(patterns.filter((p) => examples(p, true).length), rnd);
  const [easyMate, normalMate] = shuffle(patterns.filter((p) => p !== hardMate), rnd);
  const mates = ([[easyMate, 'easy'], [normalMate, 'normal'], [hardMate, 'hard']] as const)
    .map(([pattern, level]): Task => ({ kind: 'mate', pattern, pos: sample(examples(pattern, level === 'hard'), rnd), level }));

  // One you have to play should be more than a move or two.
  const hardOpening = sample(essentials.filter((n) => byName.get(n)![0].length >= 5), rnd);
  const [easyOpening, normalOpening] = shuffle(essentials.filter((n) => n !== hardOpening), rnd);
  const openings = ([[easyOpening, 'easy'], [normalOpening, 'normal'], [hardOpening, 'hard']] as const)
    .map(([name, level]): Task => ({ kind: 'opening', name, sans: sample(byName.get(name)!, rnd), level }));

  return [...moves, ...mates, ...openings];
}
