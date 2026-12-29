// The names of the mating patterns. The positions are in mates.ts, so that pages without them don't download them.
import data from '../data/patterns.json';

export interface Pattern { id: string; name: string; aka: string[]; how: string; like?: string[] }
export const patterns = data as Pattern[];
export const uci = (u: string) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
