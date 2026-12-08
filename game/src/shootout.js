// Harbor Derby — the penalty shootout.
// Five kicks each, alternating. The human shoots first: aim with the mouse
// inside the goal and click to strike; the keeper dives at a seeded spot.
// Then the human is the keeper: slide with A/D or arrows, Space to dive.
// A kick is scored when the ball's target is outside the keeper's reach.

import { GOAL, SHOOTOUT_KICKS, goalCenterY, pitchLeft, pitchRight } from './config.js';
import { clamp, mulberry32 } from './random.js';

export function makeShootout() {
  return {
    rng: mulberry32(777),
    round: 1, // 1..5
    turn: 'shoot', // shoot | keep
    kicks: [], // {team, scored} in order
    score: [0, 0],
    phase: 'aim', // aim | flight | result | done
    phaseT: 0,
    aim: { x: 0, y: 0 },
    keeperX: 0,
    keeperY: 0,
    diveX: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0, flying: false },
    keeperReach: 46,
    result: null,
    message: '',
  };
}

function goalBox() {
  const gx = pitchRight();
  const cy = goalCenterY();
  return { x0: gx - 130, x1: gx - 8, y0: cy - GOAL.halfWidth, y1: cy + GOAL.halfWidth };
}

function setupKick(s) {
  s.phase = 'aim';
  s.phaseT = 0;
  s.aim.x = pitchRight() - 60;
  s.aim.y = goalCenterY();
  s.keeperX = pitchRight() - 14;
  s.keeperY = goalCenterY();
  s.diveX = 0;
  s.ball.x = pitchRight() - 300;
  s.ball.y = goalCenterY() + 40;
  s.ball.vx = 0;
  s.ball.vy = 0;
  s.ball.flying = false;
  s.message =
    s.turn === 'shoot'
      ? `Kick ${s.round} of ${SHOOTOUT_KICKS} — aim in the goal, click to shoot`
      : `Kick ${s.round} of ${SHOOTOUT_KICKS} — you are the keeper: A/D to slide, Space to dive`;
}

export function startShootout(s) {
  s.round = 1;
  s.turn = 'shoot';
  s.kicks = [];
  s.score = [0, 0];
  s.result = null;
  setupKick(s);
}

function finishKick(s, scored) {
  const team = s.turn === 'shoot' ? 0 : 1;
  s.kicks.push({ team, scored });
  if (scored) s.score[team] += 1;
  s.phase = 'result';
  s.phaseT = 0;
  s.message = scored ? 'GOAL!' : 'SAVED!';
}

function nextKick(s) {
  if (s.turn === 'shoot') {
    s.turn = 'keep';
  } else {
    s.turn = 'shoot';
    s.round += 1;
  }
  if (s.round > SHOOTOUT_KICKS) {
    s.phase = 'done';
    const [a, b] = s.score;
    s.result = a > b ? 'win' : a < b ? 'lose' : 'draw';
    s.message =
      s.result === 'win'
        ? 'Harbor Lights win the shootout!'
        : s.result === 'lose'
          ? 'Ember Rovers win the shootout.'
          : 'Dead level after five kicks each.';
    return;
  }
  setupKick(s);
}

// The human shoots: the mouse picks the target inside the goal mouth.
export function shootoutShoot(s, input) {
  const box = goalBox();
  const m = input.mouse;
  s.aim.x = clamp(m.x, box.x0, box.x1);
  s.aim.y = clamp(m.y, box.y0, box.y1);
  if (input.mouse.clicked) {
    // The keeper dives at a seeded spot: near a post, centre, or the corner.
    const r = s.rng();
    const cy = goalCenterY();
    const pick = r < 0.34 ? cy - GOAL.halfWidth + 14 : r < 0.67 ? cy + GOAL.halfWidth - 14 : cy;
    s.diveX = pick;
    s.ball.flying = true;
    const dx = s.aim.x - s.ball.x;
    const dy = s.aim.y - s.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    s.ball.vx = (dx / d) * 780;
    s.ball.vy = (dy / d) * 780;
    s.phase = 'flight';
    s.phaseT = 0;
  }
}

// The human keeps: slide along the line, dive with Space.
export function shootoutKeep(s, input, dt) {
  const cy = goalCenterY();
  const vec = input.moveVector();
  if (vec) {
    s.keeperY = clamp(s.keeperY + vec.y * 320 * dt, cy - GOAL.halfWidth + 8, cy + GOAL.halfWidth - 8);
    s.keeperX = clamp(s.keeperX + vec.x * 200 * dt, pitchLeft() + 40, pitchRight() - 8);
  }
  if (input.wasPressed('Space') && s.phase === 'aim') {
    // The AI kicker aims at a seeded spot; the dive commits the keeper.
    const r = s.rng();
    const pick = r < 0.3 ? cy - GOAL.halfWidth + 12 : r < 0.6 ? cy + GOAL.halfWidth - 12 : cy + (s.rng() - 0.5) * 40;
    s.aim.x = pitchRight() - 40;
    s.aim.y = pick;
    s.diveX = s.keeperY;
    s.ball.flying = true;
    const dx = s.aim.x - s.ball.x;
    const dy = s.aim.y - s.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    s.ball.vx = (dx / d) * 780;
    s.ball.vy = (dy / d) * 780;
    s.phase = 'flight';
    s.phaseT = 0;
  }
}

export function stepShootout(s, input, dt) {
  if (s.phase === 'aim') {
    if (s.turn === 'shoot') shootoutShoot(s, input);
    else shootoutKeep(s, input, dt);
    return;
  }
  if (s.phase === 'flight') {
    s.phaseT += dt;
    const b = s.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // The keeper lunges toward the dive spot while the ball flies.
    const targetY = s.diveX || s.keeperY;
    s.keeperY += (targetY - s.keeperY) * Math.min(1, dt * 14);
    if (s.phaseT > 0.42) {
      // Saved when the keeper's dive lands within reach of the ball.
      const saved = Math.abs(s.keeperY - s.aim.y) < s.keeperReach && Math.abs(s.keeperY - s.aim.y) > -1;
      finishKick(s, !saved);
    }
    return;
  }
  if (s.phase === 'result') {
    s.phaseT += dt;
    if (s.phaseT > 1.4) nextKick(s);
  }
}

export { goalBox };
