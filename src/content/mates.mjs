// The 30 named mates. `theme` patterns get their positions from real Lichess games (data-src/mate-puzzles.json);
// the others use the hand-made or historical positions below. `hard` is how many plies before mate hard mode starts.
// `like` lists patterns that genuinely overlap: they are never offered as wrong answers and are accepted when typed.
export const patterns = [
  { id: 'anastasia', theme: 'anastasiaMate', name: "Anastasia's Mate", aka: [], how: "A knight and a rook trap the king against the edge of the board. The knight covers the two squares beside it, and the king's own piece blocks the last way out." },
  { id: 'anderssen', name: "Anderssen's Mate", aka: [], how: 'A rook or queen lands on the back rank next to the king, protected by a pawn. The pawn also takes away an escape square.' },
  { id: 'arabian', theme: 'arabianMate', name: 'Arabian Mate', aka: [], how: 'A rook mates a cornered king from the very next square. The knight does two jobs: it protects the rook and covers the other escape.' },
  { id: 'backrank', theme: 'backRankMate', name: 'Back Rank Mate', aka: ['corridor mate'], how: "A rook or queen checks along the back rank while the king is stuck behind its own pawns." },
  { id: 'balestra', theme: 'balestraMate', name: 'Balestra Mate', aka: [], how: 'The bishop gives the mate and the queen, from a distance, covers every other escape square.' },
  { id: 'blackburne', name: "Blackburne's Mate", aka: [], how: 'Two bishops and a knight work together. One bishop mates beside the king, the knight protects it, and the other bishop rules the long diagonal.' },
  { id: 'blindswine', theme: 'blindSwineMate', name: 'Blind Swine Mate', aka: ['blind pigs mate', 'pigs on the seventh'], how: 'Two rooks on the seventh rank eat their way to the king, whose own rook blocks the exit.' },
  { id: 'boden', theme: 'bodenMate', name: "Boden's Mate", aka: [], how: 'Two bishops mate on crossing diagonals, usually against a king that castled queenside and is boxed in by its own pieces.' },
  { id: 'damiano', name: "Damiano's Mate", aka: [], how: 'An advanced pawn boxes the king in and protects the queen, who mates diagonally in front of him. Rook sacrifices in the corner often clear the way.' },
  { id: 'doublebishop', theme: 'doubleBishopMate', name: 'Double Bishop Mate', aka: ['two bishops mate'], how: "Two bishops on neighbouring diagonals sweep the board. Compare Boden's Mate, where the diagonals cross." },
  { id: 'dovetail', theme: 'dovetailMate', name: 'Dovetail Mate', aka: ["cozio's mate"], how: "The queen mates diagonally next to the king. The two squares she doesn't cover are filled by the king's own pieces." },
  { id: 'epaulette', theme: 'epauletteMate', name: 'Epaulette Mate', aka: ['epaulet mate'], how: "The king's own pieces sit on both sides of him like shoulder ornaments, and the queen mates from the front." },
  { id: 'fool', name: "Fool's Mate", aka: [], how: 'The fastest mate in chess. White opens the e1–h4 diagonal with the f- and g-pawns, and the queen lands on h4.' },
  { id: 'greco', name: "Greco's Mate", aka: [], how: 'The bishop covers the square beside the cornered king, his own pawn blocks another, and a rook or queen mates down the open edge file.' },
  { id: 'hook', theme: 'hookMate', name: 'Hook Mate', aka: [], how: 'A chain of protection: a pawn guards the knight, the knight guards the rook, and the rook mates.' },
  { id: 'killbox', theme: 'killBoxMate', name: 'Kill Box Mate', aka: ['box mate'], how: 'A rook mates right beside the king while the queen protects it diagonally, closing a three-by-three box.' },
  { id: 'ladder', name: 'Ladder Mate', aka: ['lawnmower mate', 'lawn mower mate', 'staircase mate', 'two rook mate', 'rook roller', 'roller mate'], how: 'Two heavy pieces take turns cutting off ranks until the king runs out of board.' },
  { id: 'legal', name: "Légal's Mate", aka: ['legal trap', 'legalls mate'], how: 'White lets the queen go, checks on f7 with the bishop, and mates with the knights against a king that never castled.' },
  { id: 'lolli', name: "Lolli's Mate", aka: [], how: 'A pawn wedged into a broken fianchetto protects the queen, who mates directly in front of the king.' },
  { id: 'mayet', name: "Mayet's Mate", aka: [], like: ['opera'], how: "The rook mates next to the king, protected from far away by a bishop. A long-distance cousin of the Opera Mate." },
  { id: 'morphy', theme: 'morphysMate', name: "Morphy's Mate", aka: [], how: 'The rook shuts the king in along a file and the bishop gives mate on the long diagonal.' },
  { id: 'opera', theme: 'operaMate', name: 'Opera Mate', aka: [], like: ['mayet'], how: "The rook lands on the back rank beside an uncastled king, protected by the bishop. Named after Morphy's game at the Paris Opera." },
  { id: 'pillsbury', theme: 'pillsburysMate', name: "Pillsbury's Mate", aka: [], how: "The reverse of Morphy's Mate: the bishop shuts the king in and the rook gives mate along the file." },
  { id: 'reti', name: "Réti's Mate", aka: [], how: "A bishop mates a king trapped by four of his own pieces, protected by a rook or queen. From Réti against Tartakower, Vienna 1910." },
  { id: 'scholar', name: "Scholar's Mate", aka: ['four move checkmate', '4 move checkmate'], how: 'The four-move mate: queen and bishop team up on f7, which only the king defends.' },
  { id: 'smothered', theme: 'smotheredMate', name: 'Smothered Mate', aka: ["philidor's legacy", 'lucena mate'], how: "A lone knight mates a king completely walled in by his own pieces, often after a queen sacrifice right beside him." },
  { id: 'suffocation', name: 'Suffocation Mate', aka: [], how: 'The knight gives mate while a bishop covers the exits on the long diagonal. The rest is blocked by the king\'s own pieces.' },
  { id: 'swallow', theme: 'swallowstailMate', name: "Swallow's Tail Mate", aka: ['gueridon mate', 'swallowtail mate'], how: "The queen mates from directly beside the king, and the two squares diagonally behind him are blocked by his own pieces." },
  { id: 'triangle', theme: 'triangleMate', name: 'Triangle Mate', aka: [], how: 'Queen and rook form a triangle with the king: the queen mates and the rook protects her along the line.' },
  { id: 'vukovic', theme: 'vukovicMate', name: 'Vuković Mate', aka: ['vukovics mate'], how: 'The rook mates at the edge with support from another piece, while the knight covers the remaining squares.' },
];

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// line: SAN from `fen` to mate. solution: how many plies at the end are the forced finish (default: all).
// variants: also use the mirrored board and the same position with colours swapped.
export const positions = [
  { p: 'fool', fen: START, line: 'f3 e5 g4 Qh4#', solution: 1 },
  { p: 'fool', fen: START, line: 'f4 e6 g4 Qh4#', solution: 1 },
  { p: 'fool', fen: START, line: 'g4 e5 f3 Qh4#', solution: 1 },
  { p: 'scholar', fen: START, line: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', solution: 1 },
  { p: 'scholar', fen: START, line: 'e4 e5 Qh5 Nc6 Bc4 d6 Qxf7#', solution: 1 },
  { p: 'scholar', fen: START, line: 'e4 e5 Bc4 Bc5 Qf3 Nc6 Qxf7#', solution: 1 },
  { p: 'legal', fen: START, line: 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', solution: 3 },
  { p: 'legal', fen: START, line: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', solution: 3 },
  { p: 'reti', fen: START, line: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#', solution: 5 },
  { p: 'lolli', variants: true, fen: 'r4rk1/pb3p1p/1p3Pp1/8/8/6P1/PP1Q1P1P/6K1 w - - 0 1', line: 'Qh6 Rfc8 Qg7#' },
  { p: 'damiano', variants: true, fen: '5rk1/pp4p1/2n3P1/4p3/8/2P5/PP3PP1/3Q2KR w - - 0 1', line: 'Rh8+ Kxh8 Qh5+ Kg8 Qh7#' },
  { p: 'blackburne', variants: true, fen: 'r4rk1/pb3p2/1p2p1p1/6Nn/8/1P1B4/PB3PPP/3Q2K1 w - - 0 1', line: 'Qxh5 gxh5 Bh7#' },
  { p: 'greco', variants: true, fen: 'r4r1k/ppq3pp/2p5/4N3/2B5/4R3/PP3PP1/6K1 w - - 0 1', line: 'Ng6+ hxg6 Rh3#' },
  { p: 'anderssen', variants: true, fen: '1r6/p4pPk/1p3K2/8/8/8/PP6/4R3 w - - 0 1', line: 'Rh1+ Kg8 Rh8#' },
  { p: 'mayet', variants: true, fen: 'r7/pp3p1k/2p3p1/8/3B4/6P1/PP3PK1/4R3 w - - 0 1', line: 'Rh1+ Kg8 Rh8#' },
  { p: 'suffocation', variants: true, fen: 'r4r2/pp2Bpkp/6p1/3N2P1/8/8/PPP2P1P/6K1 w - - 0 1', line: 'Bf6+ Kg8 Ne7#' },
  { p: 'ladder', variants: true, fen: '8/6k1/2R4p/1R6/8/8/5PPP/6K1 w - - 0 1', line: 'Rb7+ Kg8 Rc8#' },
];
