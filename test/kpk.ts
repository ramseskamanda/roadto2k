// King and pawn against king, solved exactly: who wins from every position. White has the pawn.
const F = (s: number) => s & 7, R = (s: number) => s >> 3;
export const sq = (n: string) => n.charCodeAt(0) - 97 + 8 * (+n[1] - 1);
export const near = (a: number, b: number) => Math.abs(F(a) - F(b)) <= 1 && Math.abs(R(a) - R(b)) <= 1;
/** Does the pawn on p attack t? */
export const hits = (p: number, t: number) => R(t) === R(p) + 1 && Math.abs(F(t) - F(p)) === 1;
const all = Array.from({ length: 64 }, (_, s) => s), steps = all.map((s) => all.filter((t) => t !== s && near(s, t)));
const white = new Uint8Array(1 << 18), black = new Uint8Array(1 << 18), at = (k: number, p: number, e: number) => (k << 12) | (p << 6) | e;

for (let more = true; more;) {
  more = false;
  for (let p = 8; p < 56; p++) for (const k of all) if (k !== p) for (const e of all) {
    if (e === p || near(k, e)) continue;
    const i = at(k, p, e), up = p + 8;
    if (!white[i] && !hits(p, e)) {
      const free = up !== k && up !== e;
      const push = free && (R(p) === 6 ? !near(e, up) || near(k, up) : black[at(k, up, e)] || (R(p) === 1 && up + 8 !== k && up + 8 !== e && black[at(k, up + 8, e)]));
      if (push || steps[k].some((t) => t !== p && !near(t, e) && black[at(t, p, e)])) { white[i] = 1; more = true; }
    }
    if (!black[i]) {
      const to = steps[e].filter((t) => !near(t, k) && !hits(p, t));
      if (to.length && to.every((t) => t !== p && white[at(k, p, t)])) { black[i] = 1; more = true; }
    }
  }
}
export const wins = (king: number, pawn: number, enemy: number, whiteToMove: boolean) => !!(whiteToMove ? white : black)[at(king, pawn, enemy)];
