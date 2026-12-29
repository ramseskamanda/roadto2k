# Road to 2k

A personal chess trainer for reaching 2000 on Chess.com in 2027. It is a static Astro site: no server, no accounts, and progress is saved in your browser.

| Trainer | What it does |
| --- | --- |
| Daily challenge | Ten exercises a day: four moves to find, three mates and three openings. A calendar, your streak and your longest streak show the days you've done. |
| Checkmates | 30 named mates. Learn: see how each one traps the king. Easy: four choices. Normal: type the name. Hard: name it from two or more moves away. |
| Openings | 3,177 names. Learn: step through with a reason for every move, then on to the lines that follow. The ones you play most come first, then the popular ones, then the rest by first moves. Easy, Normal, and Hard, where you play the line. |
| Endgames | The basic mates, up to bishop and knight, and the pawn and rook endings that decide games. Learn: the rule for each, step by step through an example. Practice: play it out against Stockfish, to win or to hold the draw. |
| Vision | See a move in notation, play it, repeat against the clock. The board has no coordinates unless you switch them on in Settings. |
| Play it out | Take over a position from your last 30 days on Chess.com, or from a master game, see the moves that led to it, and finish it against Stockfish. |

Once you've connected Chess.com or practised a little, the home page suggests up to three things to work on: the opening that costs you the most points for your opponents' ratings, the last thing you got wrong, and a next step that suits your rating. The rules are in `src/lib/recommend.ts`.

Settings, in the header of every page, changes the pieces, board colours, legal-move dots, last-move highlight, coordinates, animation, which way round the board is, and whether quizzes move on by themselves. It can also save your progress to a file and load it back, on this computer or another one.

← and → step back and forth through the moves on any board.

## What it connects to

There is no server, key or account of ours behind the site, so there is nothing of ours to abuse or run up. Your own browser asks for these, from your own connection:

- **Chess.com's public API**, read-only, only once you've entered a username: your ratings when you open the home page, and the last 30 days of games at most every six hours, plus once per visit when you play your own games. A username can only be typed in or loaded from a backup, never passed in a link, and only letters, numbers, dashes and underscores are accepted.
- **Lichess' masters database**, when you ask for a master game.

Your username and progress stay in your browser. Backups contain the username, so `.gitignore` keeps them out of the repository.

## Run it

You need [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

`bun test` checks the answer matching, the daily challenge, backups and the mate explanations, and has Stockfish confirm the hand-made mates and the longer opening lines. `bun run data` rebuilds `src/data` after you edit anything in `src/content` or `data-src`.

## Where to change things

- `src/content/openings.txt`: the idea and both sides' plans for each opening. A `*` adds it to Essentials.
- `src/content/lines.txt`: longer main lines for the openings you play most.
- `src/content/moves.txt`: the reason for each move. Moves without one get a short factual description from `src/lib/explain.ts`.
- `src/content/mates.mjs`: the mate names, accepted spellings, descriptions and hand-made positions.
- `scripts/fetch-popular.mjs`: counts master games for the "popular" list. Run it only when the starred openings change, then `bun run data`.
- `src/components/Settings.astro`: the settings popup. Board colours are at the top of `src/styles/board.css`, piece sets in `src/styles/pieces.css` and `src/assets/pieces`.

## Deploying

`.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main`. In the repository settings, set Pages → Source to "GitHub Actions". If the repository name or owner changes, update `site` and `base` in `astro.config.mjs`.

## Credits and licences

This project is GPL-3.0-or-later, because the board library and engine are.

- Board: [Chessground](https://github.com/lichess-org/chessground), GPL-3.0-or-later
- Engine: [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19 Lite, GPL-3.0
- Move rules: [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Pieces: six sets with different licences, listed in [`public/piece-licences.txt`](public/piece-licences.txt)
- Opening names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0
- Mate positions: [Lichess puzzles](https://database.lichess.org/#puzzles), CC0
- Your games: Chess.com public API. Master games: Lichess opening explorer.
