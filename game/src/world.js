// Harbor Derby — the match world: players, ball, kickoffs and goals.
// A player is {team, role, x, y, vx, vy, homeX, homeY, hasBall, kickCd}.
// The ball is {x, y, vx, vy, owner}. Possession is soft: the nearest player
// within reach dribbles it; a kick sets it free with velocity.

import {
  BALL_R,
  FORMATIONS,
  GOAL,
  MATCH_SECONDS,
  PITCH,
  PLAYER_R,
  PLAYER_SPEED,
  ROLES,
  SQUADS,
  TEAMS,
  goalCenterY,
  pitchBottom,
  pitchCenterX,
  pitchCenterY,
  pitchLeft,
  pitchRight,
  pitchTop,
} from './config.js';
import { clamp, dist, mulberry32 } from './random.js';

export function makePlayer(team, index, formationKey) {
  const spots = FORMATIONS[formationKey].spots;
  const spot = spots[index];
  const dir = TEAMS[team].attackDir;
  const homeX = PITCH.x + (dir === 1 ? spot[0] : 1 - spot[0]) * PITCH.w;
  const homeY = PITCH.y + spot[1] * PITCH.h;
  return {
    team,
    index,
    role: ROLES[index],
    name: SQUADS[team][index],
    number: index + 1,
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    vx: 0,
    vy: 0,
    face: dir,
    kickCd: 0,
    stumble: 0,
    diveTarget: 0,
    diveT: 0,
    speed: PLAYER_SPEED * (index === 0 ? 0.92 : 1),
  };
}

export function makeMatch(formationKeys) {
  const players = [];
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 5; i++) players.push(makePlayer(t, i, formationKeys[t]));
  }
  const match = {
    players,
    ball: { x: pitchCenterX(), y: pitchCenterY(), vx: 0, vy: 0, owner: null, lastTouch: 0 },
    score: [0, 0],
    clock: MATCH_SECONDS,
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseT: 0,
    scorer: null,
    scorers: [[], []],
    kickoffTeam: 0,
    rng: mulberry32(20261207),
    goalFlash: 0,
    message: '',
    messageT: 0,
  };
  resetPositions(match, 0);
  return match;
}

// Put every player on their formation spot with the ball at the centre,
// for the tactics board (no kick-off reshuffle).
export function placeFormation(match) {
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
  }
  match.ball.x = pitchCenterX();
  match.ball.y = pitchCenterY();
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = null;
}

export function resetPositions(match, kickoffTeam) {
  match.kickoffTeam = kickoffTeam;
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.kickCd = 0;
    p.stumble = 0;
  }
  // The kicking team's forward and midfielder take the centre spots.
  const fw = match.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  const mf = match.players.find((p) => p.team === kickoffTeam && p.role === 'MF');
  fw.x = pitchCenterX() - TEAMS[kickoffTeam].attackDir * 26;
  fw.y = pitchCenterY();
  mf.x = pitchCenterX() - TEAMS[kickoffTeam].attackDir * 60;
  mf.y = pitchCenterY() + 34;
  match.ball.x = pitchCenterX();
  match.ball.y = pitchCenterY();
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = fw;
  match.ball.lastTouch = kickoffTeam;
  match.phase = 'kickoff';
  match.phaseT = 0;
}

export function nearestPlayer(match, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== team) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Move a player towards a target point, capped at their speed.
export function moveToward(p, tx, ty, dt, speedScale) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const sp = p.speed * (speedScale ?? 1);
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.face = Math.abs(dx) > 4 ? Math.sign(dx) : p.face;
}

export function keepOnPitch(p) {
  p.x = clamp(p.x, pitchLeft() + PLAYER_R, pitchRight() - PLAYER_R);
  p.y = clamp(p.y, pitchTop() + PLAYER_R, pitchBottom() - PLAYER_R);
}

// A kick: the ball leaves the kicker toward (tx, ty) at `power` px/s.
export function kickBall(match, kicker, tx, ty, power) {
  const b = match.ball;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * power;
  b.vy = (dy / d) * power;
  b.owner = null;
  b.lastTouch = kicker.team;
  kicker.kickCd = 0.45;
}

// Step the ball: friction, walls, goal mouths, and player contact.
export function stepBall(match, dt, onGoal) {
  const b = match.ball;
  if (b.owner) {
    // Dribble: the ball rides just ahead of its owner.
    b.x = b.owner.x + b.owner.face * (PLAYER_R + BALL_R - 2);
    b.y = b.owner.y;
    b.vx = 0;
    b.vy = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const decay = Math.exp(-0.4 * dt);
  b.vx *= decay;
  b.vy *= decay;
  if (Math.hypot(b.vx, b.vy) < 6) {
    b.vx = 0;
    b.vy = 0;
  }

  const cy = goalCenterY();
  const inMouth = Math.abs(b.y - cy) < GOAL.halfWidth - 2;
  // A goal is the ball's edge crossing the goal line inside the mouth.
  // The line is a wall anywhere else, so check the goal first: testing the
  // centre against the line after the wall check would let the wall bounce
  // the ball away before its centre ever crossed.
  if (b.x - BALL_R < pitchLeft()) {
    if (inMouth) {
      onGoal(1);
      return;
    }
    b.x = pitchLeft() + BALL_R;
    b.vx = Math.abs(b.vx) * 0.55;
  }
  if (b.x + BALL_R > pitchRight()) {
    if (inMouth) {
      onGoal(0);
      return;
    }
    b.x = pitchRight() - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.55;
  }
  if (b.y - BALL_R < pitchTop()) {
    b.y = pitchTop() + BALL_R;
    b.vy = Math.abs(b.vy) * 0.55;
  }
  if (b.y + BALL_R > pitchBottom()) {
    b.y = pitchBottom() - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.55;
  }
}

// Claim the ball when a player runs into it; a loose ball is picked up by
// whoever reaches it first. A tackle steals from a dribbling opponent.
export function stepPossession(match) {
  const b = match.ball;
  if (b.owner) {
    const owner = b.owner;
    for (const p of match.players) {
      if (p === owner || p.team === owner.team) continue;
      if (p.kickCd > 0) continue;
      if (dist(p.x, p.y, b.x, b.y) < PLAYER_R + BALL_R + 3) {
        // Tackle: one attempt per 0.7 s, so a dribbler can beat a
        // defender or slip a pass before the challenge lands.
        p.kickCd = 0.7;
        if (match.rng() < 0.32) {
          b.owner = p;
          b.lastTouch = p.team;
          owner.stumble = 0.35;
        } else {
          p.stumble = 0.4;
        }
      }
    }
    return;
  }
  if (Math.hypot(b.vx, b.vy) > 620) return; // too fast to trap
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.stumble > 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < PLAYER_R + BALL_R + 4) {
    const speed = Math.hypot(b.vx, b.vy);
    // A fast ball beats a clean trap: the keeper parries it wide and out
    // of the danger zone, back into play (a rebound), instead of
    // smothering every shot.
    if (best.role === 'GK' && speed > 320) {
      const away = b.y >= goalCenterY() ? 1 : -1;
      b.vx = -b.vx * 0.55;
      b.vy = away * (240 + match.rng() * 140);
      best.kickCd = 0.8;
      return;
    }
    b.owner = best;
    b.vx = 0;
    b.vy = 0;
    b.lastTouch = best.team;
  }
}

export function goalScored(match, team, onEvent) {
  match.score[team] += 1;
  const scorer = match.ball.lastTouch === team ? nearestPlayer(match, team, match.ball.x, match.ball.y) : null;
  const name = scorer ? scorer.name : TEAMS[team].short;
  match.scorers[team].push(name);
  match.scorer = { team, name };
  match.phase = 'goal';
  match.phaseT = 0;
  match.goalFlash = 1;
  match.message = `GOAL! ${TEAMS[team].name} — ${name}`;
  match.messageT = 2.6;
  if (onEvent) onEvent('goal', team);
}

export function stepMatchClock(match, dt, onEvent) {
  if (match.phase === 'play' || match.phase === 'kickoff') {
    match.clock -= dt;
    if (match.clock <= 0) {
      match.clock = 0;
      match.phase = 'fulltime';
      match.phaseT = 0;
      if (onEvent) onEvent('fulltime', null);
    }
  }
  if (match.phase === 'goal') {
    match.phaseT += dt;
    if (match.phaseT > 2.6) {
      resetPositions(match, 1 - match.scorer.team);
    }
  }
  if (match.phase === 'kickoff') {
    match.phaseT += dt;
    if (match.phaseT > 0.9) match.phase = 'play';
  }
  if (match.messageT > 0) match.messageT -= dt;
  if (match.goalFlash > 0) match.goalFlash = Math.max(0, match.goalFlash - dt * 0.5);
  for (const p of match.players) {
    if (p.kickCd > 0) p.kickCd -= dt;
    if (p.stumble > 0) p.stumble -= dt;
  }
}
