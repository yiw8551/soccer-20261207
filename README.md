# Harbor Derby — Lantern Cup Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yiw8551/soccer-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yiw8551/soccer-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete original 5-a-side soccer game that plays offline in a desktop
browser from its own static files. Harbor Lights (teal) meet Ember Rovers
(ember orange) under the harbour lights for a 2-minute match, a penalty
shootout, or a session on the tactics board.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step,
no library, no network request: the game is plain HTML, CSS and ES modules
under `game/`, with synthesised WebAudio sound effects and no assets.

## Play

- **Kick Off** — a 2-minute match. You control the Harbor Lights player
  nearest the ball (gold ring, `YOU` plate); control switches automatically.
  Move with WASD or arrow keys, shoot with Space, pass with K or a mouse
  click toward a spot. Goals pause for a
  celebration, then play restarts from kick-off. The whistle at 00:00 ends
  the match and shows the full-time card with the goalscorers.
- **Penalty Shootout** — five kicks each. Shoot by aiming inside the goal
  and clicking; keep by sliding with A/D and diving with Space.
- **Tactics Board** — pick a Harbor Lights formation (2-2-1, 1-3-1, 3-1-1),
  see both line-ups on the pitch and the teams' ratings.

Other keys: `R` rematch, `Esc` back to the menu, `M` mute.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/`
  and `screenshots/` to `/output` and writes `dossier.json` with the kit's
  vendored library. Run it as `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (pitch, teams, formations), `random.js` (seeded RNG),
  `input.js` (keyboard/mouse), `audio.js` (synth effects), `world.js`
  (players, ball, goals, clock), `ai.js` (teammates, opponents, keeper),
  `shootout.js` (penalties), `render.js` (all canvas drawing), `shots.js`
  (staged scenes for the screenshots), `main.js` (screens and game loop).
- `screenshots/` — four real renders of this game's code (see `shots.json`
  for the `?shot=` scene each one shows).
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## Screenshots

The four screenshots are frozen renders of real game states, staged by
`game/src/shots.js` through `?shot=start|play|shootout|end&seed=1`:
title/kick-off, a 1–0 match in play, a shootout kick in flight, and the
full-time card at 2–1.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yiw8551&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
