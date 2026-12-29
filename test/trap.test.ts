import { expect, test } from 'bun:test';
import { Chess, type Square } from 'chess.js';
import { positions, trap, uci } from '../src/lib/mates.ts';

const around = (k: Square) => [-1, 0, 1].flatMap((f) => [-1, 0, 1].map((r) => String.fromCharCode(k.charCodeAt(0) + f) + (+k[1] + r))).filter((s) => s !== k && /^[a-h][1-8]$/.test(s)).sort();

test('"Why it\'s mate" accounts for every square around the king, truthfully', () => {
  for (const pos of positions) {
    const c = new Chess(pos.fen);
    for (const u of pos.line.split(' ')) c.move(uci(u));
    expect(c.isCheckmate()).toBe(true);
    const t = trap(c), loser = c.turn(), winner = loser === 'w' ? 'b' : 'w';
    expect([...t.blocked, ...t.guards.flatMap((g) => [...g.covers, ...g.protects])].sort()).toEqual(around(t.king));
    for (const s of t.blocked) expect(c.get(s)?.color).toBe(loser);
    expect(t.guards.filter((g) => g.checks).map((g) => g.square).sort()).toEqual(c.attackers(t.king, winner).sort());
    for (const g of t.guards) {
      expect(c.get(g.square)).toEqual({ type: g.piece, color: winner });
      expect(g.checks || g.covers.length + g.protects.length > 0).toBe(true);
      for (const s of g.protects) expect(c.get(s)?.color).toBe(winner);
      for (const s of g.covers) expect(c.get(s)).toBeUndefined();
      // Ask the rules directly: with the king standing there and only this piece left, it is in check.
      for (const s of [...g.covers, ...g.protects]) {
        const d = new Chess(c.fen());
        d.remove(t.king); d.remove(s); d.put({ type: 'k', color: loser }, s);
        expect(d.attackers(s, winner)).toContain(g.square);
      }
    }
  }
});
