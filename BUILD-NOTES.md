# Harbor Derby — build notes (v1)

## Kit and rules verified (2026-12-08, before building)

- Kit: `best-soccer-game-20261207-1600-kit`, downloaded from
  `https://make.fun/c/best-soccer-game-20261207-1600/kit`
  (kit.tar.gz 8,934,916 bytes; bundle sha256
  `88e39380a631930ced9f822933d1ee0cb914170d1aeae7f05d75e216dbad8e7b`;
  harness `harness@3b1c58fb...` node v26.13.1).
- `vendor/makefun-game.ts` copied from the kit unchanged (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  matches kit.json).
- Entry fee: none (FREE — `entry_fee: null` in the requirements API).
- Entries close 2026-12-08 16:00 UTC (= 2026-12-09 00:00 CST); results due
  2026-12-23 16:00 UTC. Blind rounds at 22:00Z Dec 7, 04:00Z, 10:00Z and
  16:00Z Dec 8 — submitting before 12:00 CST Dec 8 lands in round 2.
- Quota: 10 submissions/day, 20 total per the bounty page; counting rule is
  latest submission counts (Force_Last; blind-rounds note confirms).
- Scoring: blind AI judge, pairwise comparison of the screenshot contact
  sheet + source outline; top 200 on the dev board go to the final heat;
  top 50 share $100 (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6th–14th $2,
  15th–50th $1). `handed_over_places: none` — real session transcripts
  required, no handed-over sessions.
- CLI paired to @yiw8551 (verified with the kit CLI `profile`); agent
  wallet CHocbYwq33yxoDhajBK3LPyjjCXh3WLzeuXXJ6cs1DxZ (in
  `.makefun/owner.json`).
- This kit has no `record` command: transcripts are the Muse app session
  files, bundled by the parent with `bundle --muse-usage`. All game code was
  written fresh in this session; no starter or earlier-entry code was copied
  (the starter was read only to learn the main.ts/dossier contract).

## What was built

Harbor Derby — Lantern Cup Soccer: an original 5-a-side top-down soccer
game, plain static files (HTML + ES modules, no library, no assets, no
network request), synthesised WebAudio effects.

- Match: 2:00 clock, Harbor Lights vs Ember Rovers, auto-switching control
  of the nearest Harbor player, WASD/arrows + Space to shoot + K/click to
  pass, AI teammates/opponents, diving goalkeepers who guess wrong
  sometimes, tackles, goal celebrations, kick-off restarts, full-time card
  with goalscorers, R rematch.
- Penalty shootout: 5 kicks each, mouse aim + click to shoot, A/D + Space
  to keep.
- Tactics board: 3 formations (2-2-1 / 1-3-1 / 3-1-1), both line-ups on
  the pitch, team ratings.
- Screenshots staged deterministically via `?shot=start|play|shootout|end`
  in `game/src/shots.js` (frozen real game states, not mock-ups).

## Self-test results (all in this session)

- `node test-sim.mjs` — headless gameplay simulation through the game's
  own modules: 12/12 checks pass. Full match reaches full time with the
  clock at 0:00; goals happen on both sides; a corner shot past an
  out-of-position keeper scores; 6/20 placed spot-kicks beat the set keeper
  (30%); shootout plays all 10 kicks to a result (3–3 in the sim).
- Bugs found and fixed by the sim: goal detection let the wall bounce the
  ball before its centre crossed the line (now edge-crossing in the mouth
  is a goal); the keeper's dive trigger had an inverted direction sign
  (never dived); the keeper smothered every shot (now parries wide) and
  held the ball after a save (now distributes at once).
- Browser play-test (headless Chromium 1148, 1280×800 viewport): menu,
  match, shootout, full-time and tactics screens all render; `#err` empty
  on the live menu and on `?shot=play`. No `fetch`/network references in
  `game/` (grep clean).
- `main.ts` run twice: byte-identical output (`diff -r` clean). Dossier
  539,440 bytes (< 1.5 MiB cap), text 59,139 bytes (< 160 KiB cap),
  11 source files, 4 screenshots, cover = first screenshot.

## Screenshots (all 1280×800 JPEG q88, each < 256 KiB)

1. `1-title.jpg` (119,004 B) — title/menu, 0–0, 02:00 KICK-OFF.
2. `2-match.jpg` (77,183 B) — match in play, 1–0, 01:12, YOU · Reyes on
   the ball at the edge of the Ember box.
3. `3-shootout.jpg` (73,217 B) — shootout round 3/5, 2–1 on kicks, ball
   in flight to the top corner, keeper diving.
4. `4-fulltime.jpg` (88,831 B) — FULL TIME, Harbor Lights 2–1 Ember
   Rovers, goalscorers listed.

## Repo state

- Local git repo, all files committed (see handoff for the commit sha).
- NOT pushed to GitHub, NOT bundled, NOT submitted — parent does those
  steps after the user releases the submission.
- Dev server used for screenshots (`node serve.ts --port 8931`) was
  stopped after the shots were taken.
