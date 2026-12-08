// Harbor Derby — team AI and the human's controlled player.
// The human always controls the Harbor Lights player nearest the ball
// (a ring marks them); everyone else plays their role: hold a formation
// spot shifted toward the ball, chase when closest, shoot when in range.
// Goalkeepers hold the goal line and dive at fast balls.

import {
  GOAL,
  PITCH,
  PLAYER_R,
  goalCenterY,
  pitchBottom,
  pitchCenterX,
  pitchCenterY,
  pitchLeft,
  pitchRight,
  pitchTop,
} from './config.js';
import { clamp, dist } from './random.js';
import { keepOnPitch, kickBall, moveToward, nearestPlayer } from './world.js';

function goalX(team) {
  return team === 0 ? pitchLeft() : pitchRight();
}

function opponentGoalX(team) {
  return team === 0 ? pitchRight() : pitchLeft();
}

function shootAtGoal(match, p, rng) {
  const gx = opponentGoalX(p.team);
  const cy = goalCenterY();
  // Aim anywhere in the mouth, corners included: a placed shot beats a
  // keeper who has committed to the wrong side.
  const spread = (rng() - 0.5) * (GOAL.halfWidth * 2 - 16);
  const tx = gx;
  const ty = clamp(cy + spread, cy - GOAL.halfWidth + 8, cy + GOAL.halfWidth - 8);
  kickBall(match, p, tx, ty, 640 + rng() * 120);
}

function passToMate(match, p, rng) {
  const mates = match.players.filter((q) => q.team === p.team && q !== p);
  // Prefer a mate further up the pitch and roughly ahead.
  const dir = p.team === 0 ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const ahead = (m.x - p.x) * dir;
    const d = dist(p.x, p.y, m.x, m.y);
    const score = ahead * 1.4 - d * 0.4 + rng() * 60;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (best) {
    kickBall(match, p, best.x + best.vx * 0.2, best.y + best.vy * 0.2, 430);
    return true;
  }
  return false;
}

// One AI player's decision for a frame. `controlled` is the human's player.
export function stepAI(match, p, dt, controlled) {
  if (p === controlled) return;
  if (p.stumble > 0) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const b = match.ball;
  const rng = match.rng;
  const isGk = p.role === 'GK';

  if (isGk) {
    // A keeper with the ball distributes at once: clear it upfield to a
    // mate instead of dribbling into trouble.
    if (b.owner === p) {
      if (!passToMate(match, p, rng)) {
        const gx = opponentGoalX(p.team);
        kickBall(match, p, gx, pitchCenterY() + (rng() - 0.5) * 240, 620);
      }
      return;
    }
    // Hold the line, shuffle with the ball, and dive at a fast ball: the
    // dive commits to where the ball was when it was struck, with error,
    // so a well-placed shot beats the keeper.
    const gx = goalX(p.team) + (p.team === 0 ? 16 : -16);
    const targetY = clamp(b.y, goalCenterY() - GOAL.halfWidth - 10, goalCenterY() + GOAL.halfWidth + 10);
    const ballComing =
      !b.owner &&
      Math.hypot(b.vx, b.vy) > 300 &&
      Math.sign(b.vx) === (p.team === 0 ? -1 : 1) &&
      dist(p.x, p.y, b.x, b.y) < 240;
    if (ballComing && p.diveT <= 0) {
      // The dive commits to the ball's projected line at the goal, with
      // error — and nearly half the time the keeper guesses the wrong side
      // entirely, so a well-placed shot beats him.
      const lineX = p.team === 0 ? pitchLeft() : pitchRight();
      const projY = b.vx !== 0 ? b.y + (b.vy / b.vx) * (lineX - b.x) : b.y;
      let target = projY + (rng() - 0.5) * 40;
      if (rng() < 0.32) target = 2 * goalCenterY() - target;
      p.diveTarget = clamp(target, goalCenterY() - GOAL.halfWidth, goalCenterY() + GOAL.halfWidth);
      p.diveT = 0.6;
    }
    if (p.diveT > 0) {
      p.diveT -= dt;
      moveToward(p, gx, p.diveTarget, dt, 1.25);
    } else {
      moveToward(p, gx, targetY, dt, 0.85);
    }
    keepOnPitch(p);
    return;
  }

  const hasBall = b.owner === p;
  if (hasBall) {
    // Dribble upfield; shoot inside the box, pass if crowded.
    const gx = opponentGoalX(p.team);
    const dGoal = dist(p.x, p.y, gx, goalCenterY());
    const nearestFoe = nearestPlayer(match, 1 - p.team, p.x, p.y);
    const foeClose = nearestFoe && dist(p.x, p.y, nearestFoe.x, nearestFoe.y) < 70;
    if (dGoal < 260 && Math.abs(p.y - goalCenterY()) < 190 && rng() < 0.03) {
      shootAtGoal(match, p, rng);
      return;
    }
    if (foeClose && rng() < 0.06) {
      if (passToMate(match, p, rng)) return;
    }
    const tx = gx;
    const ty = goalCenterY() + (p.y - goalCenterY()) * 0.4;
    moveToward(p, tx, ty, dt, 0.92);
    keepOnPitch(p);
    return;
  }

  const teamHasBall = b.owner && b.owner.team === p.team;
  const closestMate = nearestPlayer(match, p.team, b.x, b.y);
  if (!teamHasBall && closestMate === p) {
    // Chase the ball.
    const lead = 0.12;
    moveToward(p, b.x + b.vx * lead, b.y + b.vy * lead, dt, 1.05);
  } else if (teamHasBall) {
    // Support: push up into space ahead of the ball.
    const dir = p.team === 0 ? 1 : -1;
    const tx = clamp(p.homeX + (b.x - pitchCenterX()) * 0.45 + dir * 60, pitchLeft() + 30, pitchRight() - 30);
    const ty = clamp(p.homeY + (b.y - pitchCenterY()) * 0.4, pitchTop() + 30, pitchBottom() - 30);
    moveToward(p, tx, ty, dt, 0.8);
  } else {
    // Mark: sit between the ball and our goal, near our home spot.
    const gx = goalX(p.team);
    const tx = clamp((p.homeX + gx) / 2 + (b.x - pitchCenterX()) * 0.25, pitchLeft() + 30, pitchRight() - 30);
    const ty = clamp(p.homeY + (b.y - pitchCenterY()) * 0.35, pitchTop() + 30, pitchBottom() - 30);
    moveToward(p, tx, ty, dt, 0.8);
  }
  keepOnPitch(p);
}

// The human's controlled player: move with the input vector; shoot with
// Space (toward the goal, or toward the mouse when it is over the pitch),
// pass with K or a mouse click. Returns the player now controlled.
export function stepHuman(match, input, dt) {
  const b = match.ball;
  const controlled = nearestPlayer(match, 0, b.x, b.y);
  if (!controlled || controlled.stumble > 0) return controlled;
  const vec = input.moveVector();
  if (vec) {
    controlled.vx = vec.x * controlled.speed;
    controlled.vy = vec.y * controlled.speed;
    controlled.x += controlled.vx * dt;
    controlled.y += controlled.vy * dt;
    if (Math.abs(vec.x) > 0.2) controlled.face = Math.sign(vec.x);
  } else {
    controlled.vx = 0;
    controlled.vy = 0;
  }
  keepOnPitch(controlled);

  if (b.owner === controlled && controlled.kickCd <= 0) {
    if (input.wasPressed('Space') || input.wasPressed('KeyJ')) {
      // Space always shoots at the goal: the mouse is for passing, so a
      // shot never goes backwards because the cursor was left behind.
      shootAtGoal(match, controlled, match.rng);
      return controlled;
    }
    if (input.wasPressed('KeyK') || input.mouse.clicked) {
      if (input.mouse.clicked) {
        const m = input.mouse;
        const mate = match.players
          .filter((q) => q.team === 0 && q !== controlled)
          .reduce((best, q) => {
            const d = dist(m.x, m.y, q.x, q.y);
            return !best || d < best.d ? { q, d } : best;
          }, null);
        if (mate && mate.d < 130) {
          kickBall(match, controlled, mate.q.x, mate.q.y, 430);
        } else if (m.x > PITCH.x && m.x < PITCH.x + PITCH.w) {
          kickBall(match, controlled, m.clickX, m.clickY, 430);
        } else {
          passToMate(match, controlled, match.rng);
        }
      } else {
        passToMate(match, controlled, match.rng);
      }
    }
  }
  return controlled;
}

// When the human's team loses the ball, the controlled player is whoever is
// nearest to it; that switch is handled by stepHuman every frame.
export function controlledPlayer(match) {
  return nearestPlayer(match, 0, match.ball.x, match.ball.y);
}

export { PLAYER_R };
