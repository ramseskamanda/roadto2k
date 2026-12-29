import type { Result } from './match.ts';
import { saveSetting, setting } from './store.ts';

export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = v as string;
    else if (v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids);
  return el;
}

/** A small "i" button and the note it opens: while the mouse is over it, or on a click or tap until the next one elsewhere. */
export function info(label: string, ...text: string[]): [HTMLElement, HTMLElement] {
  const note = h('div', { class: 'note', popover: 'auto', id: 'info-note' }, ...text.map((t) => h('p', {}, t)));
  let pinned = false;
  const mouse = (e: Event) => (e as PointerEvent).pointerType === 'mouse';
  const button = h('button', {
    class: 'info', type: 'button', 'aria-label': label, 'aria-describedby': note.id,
    onpointerenter: (e: Event) => { if (mouse(e)) note.showPopover(); },
    onpointerleave: (e: Event) => { if (mouse(e) && !pinned) note.hidePopover(); },
    onclick: () => { pinned = true; note.showPopover(); },
  }, 'i');
  note.addEventListener('toggle', (e) => { if ((e as ToggleEvent).newState === 'closed') pinned = false; });
  return [button, note];
}

/** A remembered segmented control. Returns a getter for the current value. */
export function segment(name: string, onChange: (v: string) => void): () => string {
  const el = $(`[data-setting="${name}"]`);
  const radios = [...el.querySelectorAll<HTMLInputElement>('input')];
  const saved = setting(name, '');
  for (const r of radios) {
    if (r.value === saved) r.checked = true;
    r.addEventListener('change', () => { saveSetting(name, r.value); onChange(r.value); });
  }
  // After a click, let go of it, so that the arrow keys go to the board. Reached with Tab, they still switch options.
  el.addEventListener('pointerup', () => setTimeout(() => { if (radios.includes(document.activeElement as HTMLInputElement)) (document.activeElement as HTMLElement).blur(); }));
  return () => radios.find((r) => r.checked)!.value;
}

/** Four buttons, also on keys 1–4. */
export function askChoices(box: HTMLElement, options: string[], answer: string, done: (ok: boolean) => void) {
  const wrap = h('div', { class: 'choices' });
  const choose = (picked: string) => {
    document.removeEventListener('keydown', keys);
    for (const b of wrap.querySelectorAll('button')) {
      b.disabled = true;
      if (b.value === answer) b.classList.add('right');
      else if (b.value === picked) b.classList.add('wrong');
    }
    done(picked === answer);
  };
  const keys = (e: KeyboardEvent) => {
    if (!wrap.isConnected) return document.removeEventListener('keydown', keys);
    const o = options[+e.key - 1];
    if (o && !(e.target instanceof HTMLInputElement && e.target.type !== 'radio')) choose(o);
  };
  options.forEach((o, i) => wrap.append(h('button', { class: 'btn', value: o, 'data-key': i + 1, onclick: () => choose(o) }, o)));
  document.addEventListener('keydown', keys);
  box.replaceChildren(wrap);
}

/** Open answer. Accepts the moment you've typed enough, the way Sporcle does. */
export function askTyped(box: HTMLElement, label: string, grade: (text: string) => Result, hint: (r: Result) => string, done: (ok: boolean) => void) {
  const input = h('input', { class: 'field', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': label, placeholder: label, enterkeyhint: 'done' });
  const say = h('p', { class: 'say muted', role: 'status' });
  let over = false;
  const finish = (ok: boolean) => { if (over) return; over = true; input.disabled = true; form.replaceChildren(input); done(ok); };
  const form = h('form', { class: 'stack', onsubmit: (e: Event) => {
    e.preventDefault();
    const r = grade(input.value);
    if (r.grade === 'right') return finish(true);
    if (!input.value.trim()) return;
    say.textContent = hint(r);
    say.className = r.grade === 'close' ? 'say' : 'say bad';
    input.select();
  } }, input, h('div', { class: 'row' }, h('button', { class: 'btn', type: 'submit' }, 'Check'), h('button', { class: 'link', type: 'button', onclick: () => finish(false) }, 'Show answer')), say);
  input.addEventListener('input', () => { if (grade(input.value).grade === 'right') finish(true); });
  box.replaceChildren(form);
  if (matchMedia('(hover: hover)').matches) input.focus();
}

export const autoNext = () => setting('quiz.next', 'on') === 'on';
let turn = 0, timer = 0;
/** Call before leaving a result in any other way than its Next button. */
export function cancelNext() { turn++; clearTimeout(timer); }

// Looking back through the moves stops the countdown, so you can take your time.
globalThis.document?.addEventListener('boardlook', () => { cancelNext(); for (const b of document.querySelectorAll('.timed')) b.classList.remove('timed'); });

/** With auto-next on, presses itself: soon after a right answer, later after a wrong one so you can read it. */
export function nextButton(ok: boolean, go: () => void, after: Promise<boolean> = Promise.resolve(true)) {
  cancelNext();
  const mine = turn;
  const b = h('button', { class: 'btn main', onclick: () => { cancelNext(); go(); } }, 'Next');
  if (autoNext()) after.then((finished) => {
    if (!finished || mine !== turn) return;
    const wait = ok ? 500 : 1500;
    b.style.setProperty('--wait', `${wait}ms`);
    b.classList.add('timed');
    // The setting may have been switched off during the wait.
    timer = window.setTimeout(() => (autoNext() ? b.click() : b.classList.remove('timed')), wait);
  });
  return b;
}

export class Tally {
  private right = 0; private total = 0; private streak = 0;
  constructor(private el: HTMLElement) { this.draw(); }
  add(ok: boolean) { this.total++; if (ok) { this.right++; this.streak++; } else this.streak = 0; this.draw(); }
  private draw() {
    this.el.replaceChildren(
      h('span', {}, this.total ? `${this.right} of ${this.total} right` : 'New session'),
      h('span', {}, this.streak > 1 ? `${this.streak} in a row` : ''),
    );
  }
}
