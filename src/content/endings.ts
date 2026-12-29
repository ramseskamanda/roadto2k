// The endings worth knowing by heart. `line` is an example, one entry for each of your moves: the move, the rule it follows
// (counting from 1), why, and the reply. You're White, unless `you` says otherwise. The results behind the texts and the practice
// positions come from exact endgame tables, and the tests check them again. No page code or chess rules in here.
import { NAMES, type Id } from './ending-names.ts';

export type Step = [move: string, rule: number, why: string, reply?: string];
export interface Ending {
  id: Id;
  name: string;
  /** Under the title in Learn. */
  about: string;
  you?: 'black';
  /** What counts as done: mate, a safe new queen, taking the pawn, or not losing. */
  goal: 'mate' | 'promote' | 'stop' | 'hold';
  rules: string[];
  trap: string;
  fen: string;
  line: Step[];
  /** What the marked squares in the example are: where the enemy king can go, or the key squares of your pawn. */
  marks?: 'ways' | 'keys';
  /** Practice starts from one of these, or from its mirror image. Without them, from random squares with these pieces. */
  starts?: string[];
  pieces?: string[];
}

const mates: Ending[] = [
  {
    id: 'queen', name: NAMES.queen, goal: 'mate', marks: 'ways', pieces: ['q'],
    about: 'Perfect play needs 10 moves at most. You have 50.',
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
    id: 'rook', name: NAMES.rook, goal: 'mate', marks: 'ways', pieces: ['r'],
    about: 'Perfect play needs 16 moves at most. You have 50.',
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
    id: 'rooks', name: NAMES.rooks, goal: 'mate', marks: 'ways', pieces: ['r', 'r'],
    about: 'Perfect play needs 7 moves at most. You have 50.',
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
    id: 'bishops', name: NAMES.bishops, goal: 'mate', marks: 'ways', pieces: ['b', 'b'],
    about: 'Perfect play needs 19 moves at most. You have 50.',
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
  {
    id: 'knight', name: NAMES.knight, goal: 'mate', marks: 'ways', pieces: ['b', 'n'],
    about: 'The hardest one. Perfect play needs 33 moves at most, and you have 50. Practice starts with the king already on the edge.',
    rules: [
      "You can only force mate in a corner of your bishop's colour. The king will run to the other one: let it, and bring your king along.",
      'Then chase it along the edge to the right corner. Your knight walks a W: here f7, e5, d7, c5, b7.',
      'Between those steps, your bishop and king take away the squares it could slip out to.',
      "Put your king a knight's move from the right corner.",
      'Take the last way out, check with the knight, and mate with the bishop.',
    ],
    trap: 'Near the corner, leave the king a square to go to until you give mate, or it is stalemate.',
    fen: '6k1/5N2/5K2/8/4B3/8/8/8 w - - 0 1',
    line: [
      ['Bf5', 1, "The king wants to stay near h8, but your bishop is on light squares and that's a dark corner. The knight guards h8 and the bishop takes h7, so the king has to leave.", 'Kf8'],
      ['Bh7', 3, 'Takes g8, the way back.', 'Ke8'],
      ['Ne5', 2, 'The W begins. From e5 the knight covers d7 and f7.', 'Kd8'],
      ['Be4', 3, "The bishop covers c6 and b7, so the king can't run off that way.", 'Ke8'],
      ['Bd5', 3, 'Takes f7 and g8, for when the knight moves on.', 'Kf8'],
      ['Nd7+', 2, 'The second step of the W.', 'Ke8'],
      ['Ke6', 3, 'Your king comes along.', 'Kd8'],
      ['Kd6', 3, 'Right in front of it.', 'Ke8'],
      ['Be6', 3, 'A quiet move. The king only has d8.', 'Kd8'],
      ['Bf7', 3, 'Takes e8. There is no way back now.', 'Kc8'],
      ['Nc5', 2, 'The third step of the W.', 'Kd8'],
      ['Nb7+', 2, 'The last step. The king has to go on towards a8, a light corner.', 'Kc8'],
      ['Kc6', 3, 'Your king follows, and only b8 is left.', 'Kb8'],
      ['Kb6', 4, "A knight's move from a8.", 'Ka8'],
      ['Nc5', 5, 'The knight steps back, so the king still has b8.', 'Kb8'],
      ['Be6', 5, 'Takes c8, the last way out. Now it can only go between a8 and b8.', 'Ka8'],
      ['Bd7', 5, 'Wait, and keep c8 covered.', 'Kb8'],
      ['Na6+', 5, 'The knight checks, and only the corner is left.', 'Ka8'],
      ['Bc6#', 5, 'Mate in the light corner.'],
    ],
  },
];

const pawns: Ending[] = [
  {
    id: 'pawn', name: NAMES.pawn, goal: 'promote', marks: 'keys',
    about: 'Your king leads and the pawn follows. The marked squares decide it.',
    rules: [
      'Lead with your king. The pawn stays behind for now.',
      'Get your king to a key square: two ranks ahead of the pawn, on its file or the one next to it. From there the pawn always gets through.',
      "When the kings face each other with one square between them, you want it to be the enemy's turn. It has to step aside, and you go past on the other side.",
      "If it's your turn instead, make a small pawn move to pass it on.",
      'Push the pawn once your king is well ahead of it, or right next to it.',
    ],
    trap: 'An a- or h-pawn is different. If the enemy king reaches the corner in front of it, it is a draw.',
    fen: '8/3k4/8/8/8/4K3/3P4/8 w - - 0 1',
    line: [
      ['Kd4', 2, 'Your king goes first, straight to a key square.', 'Kd6'],
      ['d3', 4, "The kings face each other, but it's your turn. The small pawn move passes it on. The key squares move up with the pawn.", 'Kc6'],
      ['Ke5', 3, "It had to step aside, so you go past on the other side. You're on a key square again.", 'Kd7'],
      ['Kd5', 3, "Facing again, and it's the enemy's turn. No other move wins here.", 'Ke7'],
      ['Kc6', 3, 'It goes one way, you go the other.', 'Ke6'],
      ['d4', 5, 'Your king is far enough ahead. Time for the pawn to catch up.', 'Ke7'],
      ['d5', 5, 'Protected by your king.', 'Kd8'],
      ['Kd6', 3, "Facing again, on the enemy's turn. Again the only winning move.", 'Ke8'],
      ['Kc7', 3, 'Past it on the other side. Your king now covers every square the pawn still has to cross.', 'Ke7'],
      ['d6+', 5, 'With your king next to it, every step is safe.', 'Ke6'],
      ['d7', 5, 'One more.', 'Ke7'],
      ['d8=Q+', 5, 'A new queen, protected by your king.'],
    ],
    starts: ('8/k7/8/8/KP6/8/8/8 8/8/3k4/8/8/K7/2P5/8 8/3k4/8/K7/2P5/8/8/8 8/4k3/8/8/4K3/3P4/8/8 8/8/8/1k6/8/3P4/3K4/8 8/8/8/2k5/8/K7/1P6/8 8/8/1k6/8/3P4/5K2/8/8 k7/8/8/8/2P5/4K3/8/8 '
      + '8/8/6k1/8/8/8/3P1K2/8 8/3k4/8/8/8/8/1P6/1K6 8/8/3k4/8/1KP5/8/8/8 8/8/3k4/8/1K6/2P5/8/8 8/8/k7/8/8/8/1P1K4/8 8/8/8/4k3/8/8/1K1P4/8 8/8/8/4k3/8/2P5/2K5/8 8/4k3/8/8/8/8/1P6/2K5 '
      + '8/3k4/8/8/8/8/3P1K2/8 8/8/1k6/8/8/8/3P4/5K2 k7/8/8/8/8/K1P5/8/8 8/8/8/8/k7/8/2P5/4K3 8/8/8/k7/8/8/3P4/2K5 8/8/3k4/8/8/2P1K3/8/8 8/8/8/8/1k6/8/3P4/3K4 8/8/8/3k4/8/1PK5/8/8').split(' '),
  },
  {
    id: 'stop', name: NAMES.stop, you: 'black', goal: 'hold',
    about: 'The other side of king and pawn: you only have a king, and you can hold the draw.',
    rules: [
      'Get in front of the pawn and stay there.',
      'When you have to go back, go straight back, never to the side.',
      'When the enemy king steps up next to its pawn, step right in front of it, so that the kings face each other.',
      'In the end the pawn is one step from promoting, its king protects it, and you have no move left. That is stalemate, a draw.',
    ],
    trap: 'Going back to the side loses. The enemy king steps up to face yours, and now you are the one who has to give way.',
    fen: '8/4k3/8/3KP3/8/8/8/8 b - - 0 1',
    line: [
      ['Kd7', 3, "Step right in front of the king. The kings face each other, and it's the enemy's turn. Every other move loses.", 'e6+'],
      ['Ke7', 1, 'Back in front of the pawn.', 'Ke5'],
      ['Ke8', 2, 'Straight back. On d8 or f8 the enemy king would step up to face you, and you would lose.', 'Kd6'],
      ['Kd8', 3, 'It steps up, so you step in front of it.', 'e7+'],
      ['Ke8', 4, 'In front of the pawn again. To keep it, the king has to take your last squares.', 'Ke6'],
    ],
    starts: ('8/8/k7/8/2P5/3K4/8/8 8/3k4/8/8/1P1K4/8/8/8 8/8/4k3/8/8/1K1P4/8/8 k7/8/8/8/8/1KP5/8/8 4k3/8/1K6/3P4/8/8/8/8 8/8/8/4k3/1K6/3P4/8/8 3k4/8/8/1K1P4/8/8/8/8 8/8/8/3k4/1P6/8/2K5/8 '
      + '8/3k4/8/2K5/3P4/8/8/8 1k6/8/4K3/8/2P5/8/8/8 8/8/8/8/4k3/2P5/8/3K4 8/8/4k3/8/2P5/K7/8/8 2k5/8/8/3K4/2P5/8/8/8 8/8/5k2/8/8/3PK3/8/8 8/3k4/8/2PK4/8/8/8/8 2k5/8/K7/2P5/8/8/8/8 '
      + '4k3/8/8/2P5/1K6/8/8/8 2k5/8/8/1P1K4/8/8/8/8 8/8/8/8/5k2/3P4/8/1K6 8/5k2/8/8/3P1K2/8/8/8 8/8/k7/8/KP6/8/8/8 8/8/4k3/2P5/8/1K6/8/8 8/1k6/8/8/1KP5/8/8/8 3k4/8/8/1P6/K7/8/8/8').split(' '),
  },
  {
    id: 'queenpawn', name: NAMES.queenpawn, goal: 'stop',
    about: 'The pawn is one step from promoting and your king is far away. You still win.',
    rules: [
      'Bring your queen closer with checks and threats, so there is never time to promote.',
      'Keep going until the king has to step in front of its own pawn.',
      "Now the pawn can't move. Use that one turn to bring your king a step closer.",
      'Repeat until your king is close enough to help, then take the pawn.',
    ],
    trap: 'This works against a b-, d-, e- or g-pawn. The others are often only a draw, because the enemy king hides in the corner and taking the pawn is stalemate. Then your king has to be close already.',
    fen: '6Q1/8/8/1K6/8/8/3pk3/8 w - - 0 1',
    line: [
      ['Qg4+', 1, 'A check, so there is no time to promote.', 'Ke1'],
      ['Qe4+', 1, 'Closer, with another check.', 'Kf2'],
      ['Qd3', 1, 'Attacks the pawn, and a new queen on d1 would be taken. The king has to come back.', 'Ke1'],
      ['Qe3+', 2, 'The only way to keep the pawn is to step in front of it.', 'Kd1'],
      ['Kc4', 3, 'The pawn is stuck behind its own king, so yours gets a free step.', 'Kc2'],
      ['Qc3+', 2, 'The same again from the other side.', 'Kd1'],
      ['Kd3', 4, 'Another free step, and now your king helps. The threat is to take on d2 with mate.', 'Ke1'],
      ['Qxd2+', 4, 'The pawn is gone, and what is left is queen and king.'],
    ],
    starts: ('8/7K/8/8/6Q1/8/1pk5/8 4Q3/8/8/8/8/8/kp6/6K1 8/4Q3/6K1/8/8/8/3p4/2k5 8/6Q1/K7/8/8/3k4/3p4/8 2Q5/8/8/3K4/8/8/kp6/8 2Q2K2/8/8/8/8/8/1p6/k7 8/8/KQ6/8/8/8/kp6/8 8/2K5/5Q2/8/8/8/1p6/k7 '
      + '8/K7/3Q4/8/8/8/1pk5/8 3Q4/8/8/7K/8/8/2kp4/8 8/4Q3/7K/8/8/2k5/3p4/8 8/8/4Q3/8/7K/k7/1p6/8 6Q1/4K3/8/8/8/2k5/1p6/8 6Q1/4K3/8/8/8/8/1p6/2k5 8/3Q4/8/4K3/8/8/2kp4/8 1Q6/8/8/8/8/6K1/2kp4/8 '
      + '5K2/3Q4/8/8/8/8/kp6/8 8/5Q2/8/2K5/8/8/1p6/k7 8/8/3K4/8/7Q/3k4/3p4/8 8/K7/7Q/8/8/8/3p4/2k5 8/4Q3/4K3/8/8/3k4/3p4/8 8/8/2Q4K/8/8/4k3/3p4/8 8/8/7Q/8/8/2k3K1/3p4/8 8/4Q3/8/8/8/3k4/K2p4/8').split(' '),
  },
];

const rooks: Ending[] = [
  {
    id: 'lucena', name: NAMES.lucena, goal: 'promote',
    about: 'How to win with a rook and a pawn: the pawn is nearly there, but your own king is in the way.',
    rules: [
      'Check the enemy king further away, so that yours has room to come out.',
      'Put your rook on the fourth rank.',
      'Bring your king out. When the checks start, walk down towards your rook.',
      'On the fifth rank, block the next check with your rook. This is called building a bridge.',
      'Nothing stops the pawn now.',
    ],
    trap: "Don't bring your king out before the rook is on the fourth rank: the checks just drive it back. With an a- or h-pawn this doesn't work.",
    fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1',
    line: [
      ['Rd1+', 1, 'The king has to leave the d-file, and c7 is free for yours.', 'Ke7'],
      ['Rd4', 2, "The fourth rank. You'll see why in a moment.", 'Ra1'],
      ['Kc7', 3, 'Now your king can come out.', 'Rc1+'],
      ['Kb6', 3, 'Down the board, next to the pawn.', 'Rb1+'],
      ['Kc6', 3, 'Still protecting the pawn.', 'Rc1+'],
      ['Kb5', 3, 'The fifth rank. The checks are about to run out.', 'Rb1+'],
      ['Rb4', 4, "The bridge. The rook blocks the check and your king protects it. That's what it was waiting for.", 'Rxb4+'],
      ['Kxb4', 5, 'Now nothing can stop the pawn.', 'Kd7'],
      ['b8=Q', 5, 'A new queen.'],
    ],
    starts: ('1K6/1P6/4k3/8/8/r7/3R4/8 3K4/3P1k2/8/8/8/6R1/2r5/8 2K5/2P5/4k3/8/8/3R4/1r6/8 2K5/2P2k2/8/8/8/1r6/6R1/8 3K4/3P1k2/8/8/8/8/4R3/2r5 2K5/2P1k3/8/8/8/8/1r6/3R4 2K5/2P1k3/8/8/8/5R2/1r6/8 '
      + '1K6/1P1k4/8/8/8/8/r7/2R5 2K5/2P5/4k3/8/8/3R4/8/1r6 2K5/2P5/5k2/8/8/8/6R1/1r6 2K5/2P2k2/8/8/8/8/1r6/4R3 3K4/3P1k2/8/8/8/4R3/8/2r5 2K5/2P1k3/8/8/8/1r6/5R2/8 2K5/2P1k3/8/8/8/3R4/8/1r6').split(' '),
  },
  {
    id: 'philidor', name: NAMES.philidor, you: 'black', goal: 'hold',
    about: 'How to hold a draw with a rook against a rook and a pawn.',
    rules: [
      'Keep your king on the promotion square, or right next to it.',
      "Keep your rook on the sixth rank, the third row from your side. The enemy king can't step onto it.",
      'Nothing else to do? Slide the rook along that rank and wait.',
      'The moment the pawn steps onto the sixth rank, take your rook all the way down to the first.',
      'Now check from behind, and keep checking. With its pawn that far up, the king has nowhere to hide.',
    ],
    trap: "Don't go down early. Before the pawn steps up, the enemy king can hide from your checks in front of it.",
    fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1',
    line: [
      ['Rb6', 3, "Your rook already holds the sixth rank, so the king can't come forward. Just wait.", 'Ra7'],
      ['Rg6', 3, 'Keep waiting, on any square of this rank that is safe.', 'e6'],
      ['Rg1', 4, 'The pawn stepped onto your rank, so its king has lost its shelter. All the way down, for checks from behind.', 'Kd6'],
      ['Rd1+', 5, 'The threat was mate on a8. This check is the only move that holds.', 'Ke5'],
      ['Re1+', 5, "And again. The king can't come closer without losing the pawn.", 'Kf6'],
      ['Rf1+', 5, 'Wherever it goes, there is a check.', 'Ke5'],
      ['Re1+', 5, 'This can go on forever, so it is a draw.'],
    ],
    starts: ('1k6/5R2/K7/1P6/8/8/4r3/8 2k5/8/1r6/2K5/2P5/8/8/R7 2k5/8/2K5/2P1R3/8/6r1/8/8 4k3/R7/6r1/2KP4/8/8/8/8 1k6/8/2K5/1P6/8/4r3/8/5R2 8/3k4/6r1/1KP4R/8/8/8/8 2k5/7R/8/KP6/8/8/3r4/8 8/4k3/2K5/3P4/8/5r2/8/2R5 4k3/7R/8/3KP3/8/8/r7/8 3k4/R7/8/3KP3/8/8/8/6r1 4k3/R7/8/4KP2/8/8/1r6/8 '
      + '2k5/7R/8/2KP4/8/1r6/8/8 3k4/7R/8/3PK3/8/8/r7/8 4k3/1R6/8/4PK2/8/7r/8/8 3k4/7R/8/4K3/3P4/8/r7/8 2k5/7R/8/1K6/2P5/8/8/6r1 4k3/R7/8/5K2/4P3/8/1r6/8 3k4/7R/r7/3KP3/8/8/8/8 4k3/7R/1r6/3PK3/8/8/8/8 2k5/7R/8/1KP5/8/8/8/6r1 3k4/R7/8/3PK3/8/6r1/8/8').split(' '),
  },
];

export const groups: [title: string, endings: Ending[]][] = [['Basic mates', mates], ['Pawn endings', pawns], ['Rook endings', rooks]];
export const endings = groups.flatMap(([, all]) => all);
