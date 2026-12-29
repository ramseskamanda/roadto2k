import { expect, test } from 'bun:test';
import { Chess } from 'chess.js';
import { plan } from '../src/lib/daily.ts';
import { LENGTH, addDays, dayDate, dayKey, isDone, longest, score, streak, type Days } from '../src/lib/days.ts';

const all = Array(LENGTH).fill(true);

test('a day always gets the same ten exercises, and other days get others', () => {
  expect(plan('2027-03-14')).toEqual(plan('2027-03-14'));
  expect(plan('2027-03-14')).not.toEqual(plan('2027-03-15'));
});

test('every day of 2027 has a full, playable set without repeats', () => {
  for (let day = '2027-01-01'; day < '2028-01-01'; day = addDays(day, 1)) {
    const tasks = plan(day);
    expect(tasks.map((t) => t.kind)).toEqual([...Array(4).fill('move'), ...Array(3).fill('mate'), ...Array(3).fill('opening')]);
    expect(tasks.length).toBe(LENGTH);
    for (const t of tasks) {
      if (t.kind === 'move') expect(new Chess(t.fen).moves()).toContain(t.san);
      if (t.kind === 'mate' && t.level === 'hard') expect(t.pos.line).toContain(' ');
      if (t.kind === 'opening') { const c = new Chess(); for (const m of t.sans) c.move(m); }
    }
    const names = tasks.flatMap((t) => (t.kind === 'mate' ? [t.pattern.id] : t.kind === 'opening' ? [t.name] : []));
    expect(new Set(names).size).toBe(6);
  }
});

test('days follow the calendar, through clock changes and new year', () => {
  let day = '2026-12-30';
  const seen = new Set<string>();
  for (let i = 0; i < 800; i++) { seen.add(day); expect(dayKey(dayDate(day))).toBe(day); expect(addDays(addDays(day, 1), -1)).toBe(day); day = addDays(day, 1); }
  expect(seen.size).toBe(800);
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
});

test('a streak counts finished days, and today only once it is done', () => {
  const days: Days = { '2027-01-01': all, '2027-01-02': all, '2027-01-03': [true, false] };
  expect(isDone(days, '2027-01-03')).toBe(false);
  expect(score(days, '2027-01-03')).toBe(1);
  expect(streak(days, '2027-01-03')).toBe(2);
  expect(streak({ ...days, '2027-01-03': all }, '2027-01-03')).toBe(3);
  expect(streak(days, '2027-01-04')).toBe(0);
  expect(streak({}, '2027-01-04')).toBe(0);
});

test('the longest streak is remembered after it ends', () => {
  expect(longest({})).toBe(0);
  const days: Days = { '2027-01-02': all, '2027-01-01': all, '2026-12-31': all, '2027-01-05': all, '2027-01-06': [true], '2027-01-07': all };
  expect(longest(days)).toBe(3);
  expect(streak(days, '2027-01-07')).toBe(1);
  expect(longest({ '2027-01-06': [true] })).toBe(0);
});
