import { expect, test } from 'bun:test';
import { pack } from '../src/lib/backup.ts';
import { patterns } from '../src/lib/patterns.ts';
import { byName, essentials, groups, nameOf, popular } from '../src/lib/openings.ts';
import { expected, firstMoves, tally } from '../src/lib/tally.ts';
import { fromGames, fromPractice, half, levelFor, nextStep, record, tips } from '../src/lib/recommend.ts';
import type { Archived } from '../src/lib/chesscom.ts';
import type { Data, Played } from '../src/lib/store.ts';

const game = (moves: string, white: string, black: string, result: '1-0' | '0-1' | '1/2-1/2', extra: Partial<Archived> = {}): Archived => ({
  pgn: `[Event "Live Chess"]\n[Result "${result}"]\n\n${moves} ${result}\n`, rules: 'chess', rated: true, time_class: 'rapid', end_time: 0, url: '',
  white: { username: white, rating: 1600, result: result === '1-0' ? 'win' : result === '0-1' ? 'resigned' : 'agreed' },
  black: { username: black, rating: 1600, result: result === '0-1' ? 'win' : result === '1-0' ? 'resigned' : 'agreed' }, ...extra,
});
const row = (name: string, games: number, points: number, par: number, color: Played['color'] = 'white'): Played => ({ name, color, games, points, expected: par });
const blank = (): Data => ({ items: {}, best: {}, settings: {}, daily: {} } as Data);

test('reads the first moves out of a Chess.com PGN with clock times', () => {
  const pgn = '[Event "Live Chess"]\n[White "a [b]"]\n\n1. b3 {[%clk 0:09:58.1]} 1... e5 {[%clk 0:09:55]} 2. Bb2! {[%clk 0:09:50]} 2... Nc6 $1 1-0\n';
  expect(firstMoves(pgn)).toEqual(['b3', 'e5', 'Bb2', 'Nc6']);
  expect(nameOf(firstMoves(pgn))).toStartWith('Nimzo-Larsen Attack');
});

test('counts games by opening and colour, whatever the case of the username', () => {
  const list = tally([
    game('1. b3 e5 2. Bb2', 'Me', 'x', '1-0'), game('1. b3 d5 2. Bb2', 'me', 'x', '1/2-1/2'), game('1. b3 e5', 'x', 'me', '1-0'),
    game('1. b3 e5', 'me', 'x', '1-0', { rated: false }), game('', 'me', 'x', '1-0'),
  ], 'ME');
  expect(list).toEqual([row('Nimzo-Larsen Attack', 2, 1.5, 1), row('Nimzo-Larsen Attack', 1, 0, 0.5, 'black')]);
});

test('every opening it can name has a page', () => {
  // Families without a page of their own fall back to a variation.
  const list = tally([game('1. d4 d5 2. Nf3 Nf6 3. e3', 'me', 'x', '1-0')], 'me');
  expect(list.length).toBe(1);
  expect(byName.has(list[0].name)).toBe(true);
});

test('par follows the ratings', () => {
  expect(expected(1600, 1600)).toBe(0.5);
  expect(expected(1600, 2000)).toBeCloseTo(0.09, 2);
  expect([0, 0.5, 4.5, 6].map(half)).toEqual(['0', '½', '4½', '6']);
});

test('shows points and the percentage together', () => {
  expect(record(row('Bird Opening', 40, 22, 20))).toBe('40 games as White in 30 days, 22 points (55%)');
  expect(record(row('Dutch Defense', 20, 8.5, 10, 'black'))).toBe('20 games as Black in 30 days, 8½ points (43%)');
  expect(record(row('Bird Opening', 2, 0.5, 1))).toEndWith('½ point (25%)');
  expect(record(row('Bird Opening', 3, 0, 1))).toEndWith('0 points (0%)');
});

test('points at the opening that costs the most, not the one that merely lost', () => {
  const unlucky = row('French Defense', 6, 2.5, 3, 'black'), costly = row('Sicilian Defense', 16, 5, 8, 'black'), most = row('Nimzo-Larsen Attack', 30, 16, 15);
  expect(fromGames([most, costly, unlucky])?.title).toBe('Sicilian Defense');
  expect(fromGames([most, unlucky])?.why).toStartWith('Your most played opening');
  expect(fromGames([row('Bird Opening', 2, 0, 1)])).toBeNull();
  // Losing to much stronger players isn't the opening's fault.
  expect(fromGames([row('Bird Opening', 10, 2, 2)])?.why).toStartWith('Your most played opening');
});

test('practice tip is the latest miss that still stands', () => {
  const [a, b, c] = patterns, r = (w: number, streak: number, at: number) => ({ r: 0, w, streak, at });
  const items = { [`mate:${a.id}`]: r(1, 0, 10), [`mate:${b.id}`]: r(2, 0, 30), [`mate:${c.id}`]: r(1, 2, 50), 'op:Sicilian Defense': r(1, 0, 20) } as Data['items'];
  const tip = fromPractice(items)!;
  expect(tip.title).toBe(b.name);
  expect(tip.page).toBe(`checkmates/?learn=${b.id}`);
  expect(tip.why).toContain('one other checkmate');
  expect(fromPractice({ 'op:Sicilian Defense': r(1, 0, 20) } as Data['items'], 'Sicilian Defense')).toBeNull();
  expect(fromPractice({ 'end:rook': r(1, 0, 40), ...items })).toMatchObject({ title: 'Rook and king', page: 'endgames/?learn=rook' });
  expect(fromPractice({ 'end:philidor': r(1, 0, 40) } as Data['items'])).toMatchObject({ title: 'The Philidor position' });
  expect(fromPractice({})).toBeNull();
});

test('next step suits the rating', () => {
  expect([1200, 1350, 1640, 1990, 2900].map(levelFor)).toEqual([1350, 1500, 1650, 2000, 2500]);
  const d = blank();
  expect(nextStep(d)?.title).toBe('Vision');
  d.rating = { now: 1640, kind: 'rapid' };
  expect(nextStep(d)?.page).toBe('play/?level=1650');
  d.best = { 'play.win': 1, 'vision.60': 9 } as Data['best'];
  d.settings = { 'play.level': '2500' } as Data['settings'];
  expect(nextStep(d)?.title).toBe('Play it out at 1650');
  d.settings = { 'play.level': '1800' } as Data['settings'];
  expect(nextStep(d)?.title).toBe('Endgames');
  d.items = { 'end:rook': { r: 1, w: 0, streak: 1, at: 1 } };
  expect(nextStep(d)?.why).toContain("haven't been asked yet");
  Object.assign(d.items, Object.fromEntries(patterns.map((p) => [`mate:${p.id}`, { r: 1, w: 0, streak: 1, at: 1 }])));
  expect(nextStep(d)).toBeNull();
});

test('a new visitor gets no tips', () => { expect(tips(blank())).toEqual([]); });

test('tips never use games from another account', () => {
  const d = { ...blank(), user: 'me', played: { user: 'someone else', at: 1, list: [row('Bird Opening', 9, 1, 5)] } };
  expect(tips(d)).toEqual([]);
  d.played.user = 'me';
  expect(tips(d)[0].title).toBe('Bird Opening');
});

test('the sections hold every essential once, and popular ones exist', () => {
  expect(groups.flatMap(([, names]) => names)).toEqual(essentials);
  expect(popular.length).toBe(8);
  for (const n of popular) expect(byName.has(n)).toBe(true);
});

test('backups leave out the openings from your games', () => {
  const d = { ...blank(), user: 'me', played: { user: 'me', at: 1, list: [row('Bird Opening', 3, 1, 1)] } };
  expect(JSON.parse(pack(d, '2026-12-29')).data.played).toBeUndefined();
});
