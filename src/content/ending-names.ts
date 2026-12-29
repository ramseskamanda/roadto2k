// On their own, so that the home page can name an ending without downloading them all.
export const NAMES = {
  queen: 'Queen and king', rook: 'Rook and king', rooks: 'Two rooks', bishops: 'Two bishops', knight: 'Bishop and knight',
  pawn: 'King and pawn', stop: 'Stopping a pawn', queenpawn: 'Queen against a pawn',
  lucena: 'The Lucena position', philidor: 'The Philidor position',
} as const;
export type Id = keyof typeof NAMES;
