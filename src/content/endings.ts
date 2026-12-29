// The basic mates against a lone king. `line` is an example, one entry for each of White's moves: the move, the rule it follows
// (counting from 1), why, and Black's reply. `most` is how many moves perfect play ever needs. No page code or chess rules in
// here, so the home page can use the names. The tests replay every line and have Stockfish check it.
export type Step = [move: string, rule: number, why: string, reply?: string];
export interface Ending { id: string; short: string; name: string; pieces: string[]; most: number; rules: string[]; trap: string; fen: string; line: Step[] }

export const endings: Ending[] = [
  {
    id: 'queen', short: 'Queen', name: 'Queen and king', pieces: ['q'], most: 10,
    rules: [
      "Put your queen a knight's move away from the enemy king.",
      "Copy it. When the king moves a square, move your queen a square in the same direction. If you can't, pick another square a knight's move away.",
      'Stop once the king is in a corner with just two squares to step between.',
      'Leave the queen there and walk your king over.',
      'Mate with the queen right next to the king, protected by yours.',
    ],
    trap: "Don't copy the king's last step into the corner. There, a queen a knight's move away is stalemate.",
    fen: '8/8/8/7Q/4k3/8/4K3/8 w - - 0 1',
    line: [
      ['Qg5', 1, "A knight's move away: two files over and one rank up. The king can't attack the queen, and half the board is closed to it.", 'Kd4'],
      ['Qf5', 2, 'It went left, so the queen goes left.', 'Kc4'],
      ['Qe5', 2, 'Left again, so left again.', 'Kb3'],
      ['Qd4', 2, "Down and left, so the queen does the same. She's a knight's move away every time.", 'Ka3'],
      ['Qc4', 2, 'The king is on the edge now. Keep copying.', 'Kb2'],
      ['Qd3', 2, 'Down and right. It is running out of board.', 'Ka2'],
      ['Qc3', 2, 'Left.', 'Kb1'],
      ['Qd2', 2, 'Down and right. Now the queen holds the whole second rank.', 'Ka1'],
      ['Kd3', 3, 'Stop. Copying with Qc2 would be stalemate. The king only has a1 and b1, so the queen stays and your king starts walking.', 'Kb1'],
      ['Kc3', 4, 'Close enough to protect b2.', 'Ka1'],
      ['Qb2#', 5, 'Right next to the king, protected by yours.'],
    ],
  },
  {
    id: 'rook', short: 'Rook', name: 'Rook and king', pieces: ['r'], most: 16,
    rules: [
      "Use the rook as a fence, on the rank next to the enemy king. It can't cross.",
      "Bring your king up until it's a knight's move away from the enemy king.",
      'When the kings face each other with one square between them, check from the side. The king has to go back a rank.',
      'If the king comes near your rook, slide the rook to the far end of its rank.',
      "If the kings are a knight's move apart and it's your turn, wait: move the rook one square along its rank.",
      'Repeat until the king is on the edge. The same check is mate there.',
    ],
    trap: "Don't check before the kings face each other. The king just steps forward, past your fence.",
    fen: '8/3k4/8/4K3/8/8/8/7R w - - 0 1',
    line: [
      ['Rh6', 1, "The fence. The king can't come back over the sixth rank.", 'Kc7'],
      ['Kd5', 2, "A knight's move away. If the king steps to d7 now, the kings face each other.", 'Kd7'],
      ['Rh7+', 3, 'Facing, with one square between them. The check pushes it back a rank, and the fence moves up.', 'Ke8'],
      ['Kd6', 2, "A knight's move away again.", 'Kf8'],
      ['Ra7', 4, "The king was about to attack the rook from g8. On the far side it's safe, and it's the same fence.", 'Kg8'],
      ['Ke6', 2, 'Follow it along.', 'Kf8'],
      ['Rb7', 5, "A knight's move apart, but it's your turn. Wait with the rook, so the king has to move.", 'Kg8'],
      ['Kf6', 2, "A knight's move away. The king can't step to f8 without facing yours.", 'Kh8'],
      ['Kg6', 2, 'The corner leaves it one square: g8, right in front of your king.', 'Kg8'],
      ['Rb8#', 6, 'Facing, on the edge, and a check from the side.'],
    ],
  },
  {
    id: 'rooks', short: 'Rooks', name: 'Two rooks', pieces: ['r', 'r'], most: 7,
    rules: [
      "One rook is the fence: the king can't cross its rank.",
      'The other rook checks on the next rank, so the king has to go back. Now that rook is the fence.',
      'If the king comes near a rook, slide that rook to the far end of its rank first.',
      'Take turns until the king is on the edge. The last check is mate.',
    ],
    trap: 'Keep the rooks on different files, or one gets in the way of the other. You never need your king, and a queen and a rook do it the same way.',
    fen: '8/8/8/3k4/R7/8/8/1R4K1 w - - 0 1',
    line: [
      ['Rb5+', 2, "The rook on a4 is the fence. The other one checks on the next rank, and the king can't come down.", 'Kc6'],
      ['Rh5', 3, 'The king attacks this rook. Slide it to the far side. It still holds the fifth rank.', 'Kb6'],
      ['Rg4', 3, 'The other rook has to check on the sixth rank next, and on a6 the king would take it. Bring it over too, on its own file.', 'Kc6'],
      ['Rg6+', 2, 'Next rank, next check.', 'Kd7'],
      ['Rh7+', 2, 'The rooks take turns. The king is on the edge.', 'Ke8'],
      ['Rg8#', 4, 'One rook holds the seventh rank and the other checks on the eighth.'],
    ],
  },
  {
    id: 'bishops', short: 'Bishops', name: 'Two bishops', pieces: ['b', 'b'], most: 19,
    rules: [
      "Put your bishops side by side. Together they make a wall the king can't cross.",
      'Bring your king up to take away squares behind the wall.',
      'If the king only shuffles, wait with a bishop that still covers its squares.',
      "Push the king towards a corner, and put yours a knight's move from that corner.",
      'Check with one bishop to send it into the corner, then mate with the other.',
    ],
    trap: 'Near the corner, look before every quiet move: the king needs a square to go to, or it is stalemate.',
    fen: '8/3k4/8/2B5/4BK2/8/8/8 w - - 0 1',
    line: [
      ['Bd5', 1, 'Side by side. The king is shut in behind them, with only six squares left at the top.', 'Kd8'],
      ['Ke5', 2, 'The wall holds by itself, so your king has time to come up.', 'Kc7'],
      ['Ke6', 2, 'Your king takes d7.', 'Kc8'],
      ['Kd6', 2, 'And now c7 too. The king is stuck on the edge.', 'Kd8'],
      ['Bc4', 3, "A waiting move. The bishop still covers f7, so the king can't get out, and it has to pick a side.", 'Kc8'],
      ['Kc6', 4, 'It went left, so go with it. The corner will be a8.', 'Kd8'],
      ['Bf7', 4, 'Takes e8, the way back to the other side.', 'Kc8'],
      ['Be7', 4, 'Takes d8.', 'Kb8'],
      ['Kb6', 4, "A knight's move from the a8 corner. Your king covers a7, b7 and c7.", 'Ka8'],
      ['Be6', 4, 'Takes c8. The king still has b8, so it is not stalemate.', 'Kb8'],
      ['Bd6+', 5, 'The check sends it into the corner.', 'Ka8'],
      ['Bd5#', 5, 'And the other bishop mates on the long diagonal.'],
    ],
  },
];
