import { base } from './ui.ts';

export interface Search { best: string; cp: number }

/** Stockfish in a worker. Searches run one at a time, in order. Scores are from White's side, in centipawns. */
export class Engine {
  private w = new Worker(`${base}engine/stockfish-19-lite-single.js`);
  private queue: Promise<unknown> = Promise.resolve();

  constructor() { this.w.postMessage('uci'); }

  search(fen: string, { ms, elo }: { ms: number; elo?: number }): Promise<Search> {
    const job = this.queue.then(() => new Promise<Search>((resolve, reject) => {
      const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
      let cp = 0;
      const heard = (e: MessageEvent) => {
        const s = String(e.data);
        const m = s.match(/score (cp|mate) (-?\d+)/);
        if (m) cp = m[1] === 'cp' ? +m[2] : +m[2] > 0 ? 10000 - +m[2] : -10000 - +m[2];
        const b = s.match(/^bestmove (\S+)/);
        if (b) { clean(); resolve({ best: b[1], cp: cp * sign }); }
      };
      const failed = () => { clean(); reject(new Error('The chess engine could not start in this browser.')); };
      const clean = () => { this.w.removeEventListener('message', heard); this.w.removeEventListener('error', failed); };
      this.w.addEventListener('message', heard);
      this.w.addEventListener('error', failed);
      this.w.postMessage(`setoption name UCI_LimitStrength value ${elo ? 'true' : 'false'}`);
      if (elo) this.w.postMessage(`setoption name UCI_Elo value ${elo}`);
      this.w.postMessage(`position fen ${fen}`);
      this.w.postMessage(`go movetime ${ms}`);
    }));
    this.queue = job.catch(() => {});
    return job;
  }
}
