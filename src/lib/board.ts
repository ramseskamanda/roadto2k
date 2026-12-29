import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import { Chess, type Move } from 'chess.js';
import { chessComMarks } from './arrows.ts';

export type Color = 'white' | 'black';
export interface UserMove { from: string; to: string; promotion?: string }
export interface ShowOptions {
  orientation?: Color;
  lastMove?: string[] | null;
  interactive?: boolean;
  shapes?: DrawShape[];
}

export const turn = (c: Chess): Color => (c.turn() === 'w' ? 'white' : 'black');
/** A filled square. */
export const mark = (sq: string, brush = 'green'): DrawShape => ({ orig: sq as Key, brush });
export const arrow = (from: string, to: string, brush = 'green'): DrawShape => ({ orig: from as Key, dest: to as Key, brush });

export class Board {
  private cg: Api;
  private chess = new Chess();
  private last: ShowOptions = {};
  private timer = 0;
  private side: Color = 'white';
  /** How many moves before the latest one is on the board. */
  private back = 0;
  private playing = false;
  private past?: { of: Chess; fen: string; moves: Move[] };
  /** Called when you look back or forward, with the number of moves played at that point. */
  onLook?: (ply: number) => void;
  /** Takes over the arrow keys, for pages that step through moves themselves. */
  onStep?: (by: number) => void;

  constructor(private wrap: HTMLElement, public onMove?: (m: UserMove) => void) {
    const el = wrap.querySelector<HTMLElement>('.board')!;
    chessComMarks(el);
    this.cg = Chessground(el, {
      coordinates: true,
      ranksPosition: 'left',
      ...this.chosen(),
      movable: { free: false, color: undefined, showDests: true, events: { after: (a, b) => this.after(a, b) } },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      drawable: {
        brushes: {
          green: { key: 'g', color: '#ffb933', opacity: 1, lineWidth: 11 },
          red: { key: 'r', color: '#d3473a', opacity: 1, lineWidth: 11 },
          blue: { key: 'b', color: '#3a7bd3', opacity: 1, lineWidth: 11 },
          yellow: { key: 'y', color: '#e6d92f', opacity: 1, lineWidth: 11 },
        },
      },
    });
    document.addEventListener('boardsettings', () => this.cg.set(this.chosen()));
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      // Those keys already mean something in a menu, a row of options and a half-typed answer.
      const t = e.target;
      if (!by || t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && (t.type === 'radio' || t.value))) return;
      if (this.onStep) this.onStep(by);
      else if (!this.look(this.moves().length - this.back + by)) return;
      e.preventDefault();
    });
  }

  /** The moves so far. chess.js replays the whole game to list them, too slow for every press of an arrow key. */
  private moves(): Move[] {
    const of = this.chess, fen = of.fen();
    if (this.past?.of !== of || this.past.fen !== fen) this.past = { of, fen, moves: of.history({ verbose: true }) };
    return this.past.moves;
  }

  /** Shows the board as it was after that many moves. Only looks: the game itself doesn't change. */
  look(ply: number, shapes: DrawShape[] = []): boolean {
    const moves = this.moves();
    const back = moves.length - Math.max(0, Math.min(moves.length, ply));
    if (this.playing || back === this.back) return false;
    if (!back) this.show(this.chess, this.last);
    else {
      this.closePromotion();
      this.back = back;
      const at = moves.length - back;
      const then = new Chess(moves[at].before), m = moves[at - 1], color = turn(then);
      this.cg.set({ fen: then.fen(), turnColor: color, check: then.inCheck() ? color : false, lastMove: (m ? [m.from, m.to] : []) as Key[], movable: { color: undefined, dests: new Map() } });
      this.cg.setShapes([]);
      this.cg.setAutoShapes(shapes);
    }
    this.onLook?.(moves.length - back);
    document.dispatchEvent(new Event('boardlook'));
    return true;
  }

  /** The parts of the settings popup that CSS can't do. */
  private chosen() {
    const { flip, motion } = document.documentElement.dataset;
    const still = motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const orientation: Color = (this.side === 'white') === (flip !== 'on') ? 'white' : 'black';
    return { orientation, animation: { enabled: !still, duration: still ? 0 : 180 } };
  }

  show(chess: Chess, o: ShowOptions = {}) {
    this.closePromotion();
    this.chess = chess;
    this.last = o;
    this.back = 0;
    const dests = new Map<Key, Key[]>();
    if (o.interactive) for (const m of chess.moves({ verbose: true })) dests.set(m.from as Key, [...(dests.get(m.from as Key) ?? []), m.to as Key]);
    const color = turn(chess);
    this.side = o.orientation ?? this.side;
    if (o.lastMove === undefined) {
      const h = this.moves().at(-1);
      o.lastMove = h ? [h.from, h.to] : null;
    }
    this.cg.set({
      fen: chess.fen(),
      orientation: this.chosen().orientation,
      turnColor: color,
      check: chess.inCheck() ? color : false,
      lastMove: (o.lastMove ?? []) as Key[],
      movable: { color: o.interactive ? color : undefined, dests },
    });
    this.cg.setShapes([]);
    this.cg.setAutoShapes(o.shapes ?? []);
  }

  shapes(s: DrawShape[]) { this.last = { ...this.last, shapes: s }; this.cg.setAutoShapes(s); }

  /** Vision exercises hide the coordinates, unless the settings say otherwise. */
  vision(on: boolean) { this.wrap.classList.toggle('vision-board', on); }

  flash(kind: 'right' | 'wrong') {
    this.wrap.classList.remove('right', 'wrong');
    void this.wrap.offsetWidth;
    this.wrap.classList.add(kind);
  }

  /** Plays moves one by one on the shown position. Resolves false if something else took over the board. */
  async play(chess: Chess, moves: (string | UserMove)[], delay = 650): Promise<boolean> {
    const id = ++this.timer;
    this.playing = true;
    for (const m of moves) {
      await new Promise((r) => setTimeout(r, delay));
      if (id !== this.timer) return false;
      chess.move(m);
      this.show(chess);
    }
    this.playing = false;
    return true;
  }
  stop() { this.timer++; this.playing = false; }

  private after(from: Key, to: Key) {
    const p = this.chess.get(from as never);
    if (p?.type === 'p' && (to[1] === '8' || to[1] === '1')) this.askPromotion(from, to, p.color);
    else this.onMove?.({ from, to });
  }

  private askPromotion(from: Key, to: Key, color: string) {
    const o = this.cg.state.orientation;
    const file = 'abcdefgh'.indexOf(to[0]);
    const box = document.createElement('div');
    const top = (to[1] === '8') === (o === 'white');
    box.className = 'promo';
    box.style.cssText = `left:${(o === 'white' ? file : 7 - file) * 12.5}%;${top ? 'top:0;flex-direction:column' : 'bottom:0;flex-direction:column-reverse'}`;
    for (const [k, name] of [['q', 'queen'], ['n', 'knight'], ['r', 'rook'], ['b', 'bishop']]) {
      const b = document.createElement('button');
      b.className = color + k.toUpperCase();
      b.setAttribute('aria-label', `Promote to ${name}`);
      b.onclick = () => { this.closePromotion(); this.onMove?.({ from, to, promotion: k }); };
      box.append(b);
    }
    this.wrap.append(box);
    box.querySelector('button')!.focus();
    const cancel = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key !== 'Escape' : box.contains(e.target as Node)) return;
      document.removeEventListener('pointerdown', cancel, true);
      document.removeEventListener('keydown', cancel, true);
      if (box.isConnected) this.show(this.chess, this.last);
    };
    document.addEventListener('pointerdown', cancel, true);
    document.addEventListener('keydown', cancel, true);
  }
  private closePromotion() { this.wrap.querySelector('.promo')?.remove(); }
}
