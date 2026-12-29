// The opening questions. See exercises.ts for the others.
import { Chess } from 'chess.js';
import { arrow, turn, type Color } from './board.ts';
import { reset, sideName, type Done, type Stage } from './exercises.ts';
import { epd, notation, steps } from './explain.ts';
import { gradeOpening } from './match.ts';
import { byName, families, notes } from './openings.ts';
import { record, shuffle } from './store.ts';
import { askChoices, askTyped, h } from './ui.ts';

/** `pool` is where the wrong choices come from. */
export function nameOpening(s: Stage, name: string, sans: string[], level: 'easy' | 'normal', pool: string[], done: Done) {
  reset(s);
  const chess = new Chess();
  for (const m of sans) chess.move(m);
  s.board.show(chess, { orientation: 'white' });
  s.question.textContent = 'Name this opening';
  s.sub.textContent = notation(sans);
  const answered = (ok: boolean) => { record(`op:${name}`, ok); s.board.flash(ok ? 'right' : 'wrong'); done(ok); };
  if (level === 'easy') {
    // Never offer a parent or child of the answer: both would be fair answers. Prefer some from the same family.
    const fair = pool.filter((n) => !n.startsWith(name) && !name.startsWith(n));
    const fam = name.split(':')[0];
    const near = shuffle(fair.filter((n) => n.split(':')[0] === fam)).slice(0, 2);
    const rest = shuffle(fair.filter((n) => !near.includes(n)));
    const far = [...rest.filter((n) => byName.get(n)![0][0] === sans[0]), ...rest];
    askChoices(s.answer, shuffle([name, ...[...new Set([...near, ...far])].slice(0, 3)]), name, answered);
  } else {
    askTyped(s.answer, 'Type its name', (t) => gradeOpening(t, name, families),
      (r) => (r.grade === 'close' ? `${r.got}, yes. Which line exactly?` : 'Not that one. Keep trying.'), answered);
  }
}

export function playOpening(s: Stage, name: string, me: Color | 'both', done: Done) {
  reset(s);
  const { board } = s;
  const variants = byName.get(name)!;
  const allowed = new Map<string, string[]>();
  const finals = new Set<string>();
  for (const v of variants) {
    const c = new Chess();
    for (const m of v) { const k = epd(c); const a = allowed.get(k) ?? []; if (!a.includes(m)) a.push(m); allowed.set(k, a); c.move(m); }
    finals.add(epd(c));
  }
  const chess = new Chess();
  let slips = 0, tries = 0, shown = false;
  const why = h('p', { class: 'why', role: 'status' }, me === 'both' ? 'Play the moves for both sides.' : `Play ${sideName(me)}'s moves. The other side answers for you.`);
  const line = h('p', { class: 'muted' });
  s.question.textContent = `Play the ${name}`;
  s.sub.textContent = `${variants[0].length} ${variants[0].length === 1 ? 'move' : 'moves'}, counting both sides`;
  const orientation = me === 'black' ? 'black' : 'white';
  const options = () => allowed.get(epd(chess)) ?? [];
  const mine = () => me === 'both' || turn(chess) === me;
  const draw = () => { board.show(chess, { orientation, interactive: mine() && !finals.has(epd(chess)) }); line.textContent = notation(chess.history()); };
  const reason = (san: string) => steps([...chess.history(), san], notes).at(-1)!.why;

  const finish = (ok: boolean) => {
    board.onMove = undefined;
    record(`op:${name}`, ok);
    board.flash(ok ? 'right' : 'wrong');
    actions.hidden = true;
    done(ok, { verdict: ok ? 'Played perfectly' : slips ? `Done, with ${slips} ${slips === 1 ? 'slip' : 'slips'}` : 'Shown' });
  };
  const advance = (san: string) => {
    const text = reason(san);
    const ply = chess.history().length;
    chess.move(san);
    tries = 0;
    why.replaceChildren(h('b', {}, notation([san], ply)), text);
    draw();
    if (finals.has(epd(chess)) || !options().length) return finish(slips === 0);
    if (!mine()) setTimeout(() => { if (why.isConnected && !shown) advance(options()[0]); }, 700);
  };
  board.onMove = (m) => {
    const san = new Chess(chess.fen()).move(m).san;
    if (options().includes(san)) return advance(san);
    slips++; tries++;
    board.flash('wrong');
    draw();
    const good = new Chess(chess.fen()).move(options()[0]);
    if (tries > 1) board.shapes([arrow(good.from, good.to)]);
    why.replaceChildren(h('b', {}, `Not ${san}.`), tries > 1 ? `The move is ${good.san}. ${reason(good.san)}` : `Think about this: ${reason(good.san)}`);
  };
  const actions = h('div', { class: 'row' }, h('button', { class: 'link', onclick: async () => {
    actions.hidden = true;
    shown = true;
    board.onMove = undefined;
    const rest = variants.find((v) => chess.history().every((m, i) => v[i] === m)) ?? variants[0];
    const c = chess.history().every((m, i) => rest[i] === m) ? chess : new Chess();
    if (await board.play(c, rest.slice(c.history().length), 500)) { slips = 0; finish(false); }
  } }, 'Show me'));
  s.answer.replaceChildren(why, line, actions);
  draw();
  if (!mine()) setTimeout(() => { if (why.isConnected && !shown) advance(options()[0]); }, 600);
}
