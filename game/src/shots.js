// Harbor Derby — staged scenes for the screenshots.
// Each scene builds a real game state (a real match, a real shootout) and
// freezes it, so the screenshots are renders of the game's own code, not
// mock-ups. The query is ?shot=start|play|shootout|end (and &seed=N).

import { GOAL, MATCH_SECONDS, goalCenterY, pitchLeft, pitchRight, pitchTop } from './config.js';
import { mulberry32, range } from './random.js';
import { makeMatch, resetPositions } from './world.js';
import { makeShootout, startShootout } from './shootout.js';

// A match frozen mid-play: 1–0 to Harbor Lights, 01:12 left, the ball with
// the Harbor forward on the edge of the Ember box, defenders closing in.
export function stagePlay(seed) {
  const rng = mulberry32(seed);
  const match = makeMatch(['2-2-1', '2-2-1']);
  match.score = [1, 0];
  match.clock = 72;
  match.phase = 'play';
  match.scorers[0] = ['Reyes'];
  const fw = match.players.find((p) => p.team === 0 && p.role === 'FW');
  const mf = match.players.find((p) => p.team === 0 && p.role === 'MF');
  const gk = match.players.find((p) => p.team === 1 && p.role === 'GK');
  const df1 = match.players.find((p) => p.team === 1 && p.index === 1);
  const df2 = match.players.find((p) => p.team === 1 && p.index === 2);
  fw.x = pitchRight() - 260;
  fw.y = goalCenterY() - 40;
  mf.x = pitchRight() - 430;
  mf.y = goalCenterY() + 90;
  gk.x = pitchRight() - 24;
  gk.y = goalCenterY() - 18;
  df1.x = pitchRight() - 200;
  df1.y = goalCenterY() - 110;
  df2.x = pitchRight() - 190;
  df2.y = goalCenterY() + 70;
  // Scatter the outfield players across the pitch, deterministically;
  // keep both keepers near their own goals.
  for (const p of match.players) {
    if ([fw, mf, gk, df1, df2].includes(p)) continue;
    if (p.role === 'GK') continue;
    p.x = pitchLeft() + 120 + rng() * 700;
    p.y = 200 + rng() * 420;
  }
  match.ball.owner = fw;
  match.ball.x = fw.x + 20;
  match.ball.y = fw.y;
  match.message = '';
  return match;
}

// A match frozen at kick-off: 0–0, 02:00, both teams in formation.
export function stageStart() {
  const match = makeMatch(['2-2-1', '2-2-1']);
  match.clock = MATCH_SECONDS;
  match.phase = 'kickoff';
  return match;
}

// A shootout frozen mid-flight: Harbor's third kick, 2–1 on kicks, the
// keeper diving for the corner as the ball flies at it.
export function stageShootout(seed) {
  const rng = mulberry32(seed);
  const s = makeShootout();
  startShootout(s);
  s.kicks = [
    { team: 0, scored: true },
    { team: 1, scored: true },
    { team: 0, scored: true },
    { team: 1, scored: false },
  ];
  s.score = [2, 1];
  s.round = 3;
  s.turn = 'shoot';
  s.phase = 'flight';
  s.phaseT = 0.2;
  s.aim.x = pitchRight() - 40;
  s.aim.y = goalCenterY() - GOAL.halfWidth + 12;
  s.keeperY = goalCenterY() - 44;
  s.diveX = goalCenterY() - GOAL.halfWidth + 12;
  s.ball.x = pitchRight() - 120;
  s.ball.y = goalCenterY() - 18;
  s.ball.vx = 780;
  s.ball.vy = -160;
  s.ball.flying = true;
  s.message = '';
  void rng;
  return s;
}

// A match frozen at full time: 2–1 to Harbor Lights, scorers listed.
export function stageEnd() {
  const match = makeMatch(['2-2-1', '2-2-1']);
  match.score = [2, 1];
  match.clock = 0;
  match.phase = 'fulltime';
  match.phaseT = 0;
  match.scorers = [['Reyes', 'Okafor'], ['Diallo']];
  // Players drifted to their spots after the whistle; the ball rests in
  // the top-left corner so the controlled player's marker stays clear of
  // the full-time cards.
  const rng = mulberry32(5);
  for (const p of match.players) {
    p.x = p.homeX + range(rng, -40, 40);
    p.y = p.homeY + range(rng, -40, 40);
  }
  match.ball.x = pitchLeft() + 90;
  match.ball.y = pitchTop() + 70;
  match.ball.owner = null;
  return match;
}

export function stageFor(name, seed) {
  if (name === 'play') return { screen: 'match', match: stagePlay(seed) };
  if (name === 'shootout') return { screen: 'shootout', shootout: stageShootout(seed) };
  if (name === 'end') return { screen: 'match', match: stageEnd() };
  return { screen: 'menu', match: stageStart() };
}

export { resetPositions };
