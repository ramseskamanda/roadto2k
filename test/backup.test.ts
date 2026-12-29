import { expect, test } from 'bun:test';
import { merge, pack, unpack } from '../src/lib/backup.ts';
import type { Data } from '../src/lib/store.ts';

const all = Array(10).fill(true);
const empty: Data = { items: {}, best: {}, settings: {}, daily: {}, user: undefined, start: undefined };
const mine: Data = {
  items: { 'mate:smothered': { r: 3, w: 1, streak: 2, at: 500 } }, best: { 'vision.60': 21 }, settings: { 'board.pieces': 'merida' },
  daily: { '2026-12-29': all, '2026-12-30': [true, false] }, user: 'someone', start: 1500,
};

test('a backup comes back exactly as it was saved', () => {
  expect(unpack(pack(mine, '2026-12-30'))).toEqual(mine);
  expect(merge(empty, unpack(pack(mine, '2026-12-30')))).toEqual(mine);
  expect(merge(mine, mine)).toEqual(mine);
});

test('loading an old backup never loses newer progress', () => {
  const old: Data = { items: { 'mate:smothered': { r: 1, w: 1, streak: 0, at: 100 }, 'mate:arabian': { r: 1, w: 0, streak: 1, at: 90 } }, best: { 'vision.60': 12, 'vision.30': 8 }, settings: {}, daily: { '2026-12-28': all, '2026-12-29': [true] } };
  const both = merge(mine, old);
  expect(Object.keys(both.daily).sort()).toEqual(['2026-12-28', '2026-12-29', '2026-12-30']);
  expect(both.daily['2026-12-29']).toEqual(all);
  expect(both.items['mate:smothered'].at).toBe(500);
  expect(both.items['mate:arabian'].at).toBe(90);
  expect(both.best).toEqual({ 'vision.60': 21, 'vision.30': 8 });
  expect(both.settings).toEqual(mine.settings);
  expect([both.user, both.start]).toEqual(['someone', 1500]);
});

test('other files are refused, and broken entries are left out', () => {
  for (const text of ['', 'hello', '[]', 'null', '{}', '{"app":"other","version":1,"data":{}}', '{"app":"roadto2k","version":1}']) expect(() => unpack(text)).toThrow("isn't a Road to 2k backup");
  expect(() => unpack('{"app":"roadto2k","version":2,"data":{}}')).toThrow('newer version');
  const odd = { items: { a: { r: 'x' }, b: 3 }, best: { v: 'high', w: -1 }, settings: { s: 5 }, daily: { yesterday: all, '2027-01-01': ['yes'], '2027-01-02': all }, user: 7, start: 'low' };
  expect(unpack(JSON.stringify({ app: 'roadto2k', version: 1, data: odd }))).toEqual({ ...empty, daily: { '2027-01-02': all } });
});

test('a backup cannot smuggle in an address as a username', () => {
  const file = (user: string) => JSON.stringify({ app: 'roadto2k', version: 1, data: { user } });
  expect(unpack(file('Some_Player-1')).user).toBe('Some_Player-1');
  for (const bad of ['../../match', 'a/b', 'a?b', 'a b', '', 'x'.repeat(51)]) expect(unpack(file(bad)).user).toBeUndefined();
});
