// Headless gameplay test for Harbor Derby (Node, no DOM).
// Simulates a full match and a full shootout through the same modules the
// browser game uses, and asserts the match can end and goals can happen.
import { makeMatch, resetPositions, stepBall, stepMatchClock, stepPossession, goalScored, nearestPlayer, kickBall } from './game/src/world.js';
import { stepAI, stepHuman } from './game/src/ai.js';
import { makeShootout, startShootout, stepShootout } from './game/src/shootout.js';
import { mulberry32 } from './game/src/random.js';

function fakeInput() {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 640, y: 400, clicked: false, clickX: 0, clickY: 0, down: false },
    target: null,
    moveVector() {
      // Chase the ball when defending; drive at goal with the ball.
      if (!this.target) return null;
      const dx = this.target.x - this.self.x;
      const dy = this.target.y - this.self.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) return null;
      return { x: dx / d, y: dy / d };
    },
    wasPressed(code) {
      return this.pressed.has(code);
    },
    endFrame() {
      this.pressed.clear();
      this.mouse.clicked = false;
    },
  };
  return input;
}

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) failures += 1;
}

// ---- Full match simulation: the human chases the ball, shoots in range ----
const match = makeMatch(['2-2-1', '2-2-1']);
const input = fakeInput();
let goals = 0;
let shots = 0;
let steals = 0;
let lastOwner = match.ball.owner;
const dt = 1 / 60;
let t = 0;
let sawPlay = false;
let sawGoal = false;
while (t < 400 && match.phase !== 'fulltime') {
  const controlled = nearestPlayer(match, 0, match.ball.x, match.ball.y);
  input.self = controlled;
  const humanHasIt = match.ball.owner && match.ball.owner.team === 0;
  // Target: the goal when carrying, the ball when chasing.
  input.target = humanHasIt ? { x: 1240, y: 408 } : { x: match.ball.x, y: match.ball.y };
  if (
    humanHasIt &&
    Math.hypot(match.ball.x - 1240, match.ball.y - 408) < 330 &&
    match.ball.owner.kickCd <= 0
  ) {
    input.pressed.add('Space');
    shots += 1;
  }
  if (match.phase === 'play' || match.phase === 'kickoff') {
    sawPlay = true;
    const c = stepHuman(match, input, dt);
    for (const p of match.players) stepAI(match, p, dt, c);
    stepBall(match, dt, (team) => {
      goals += 1;
      sawGoal = true;
      goalScored(match, team, null);
    });
    stepPossession(match);
    if (match.ball.owner !== lastOwner) {
      steals += 1;
      lastOwner = match.ball.owner;
    }
  }
  stepMatchClock(match, dt, null);
  input.endFrame();
  t += dt;
}
check('match reaches play phase', sawPlay);
check('match ends at full time (phase=fulltime)', match.phase === 'fulltime');
check('clock hits 0:00', match.clock === 0);
check('at least one goal was scored in the simulation', sawGoal);
console.log(`  simulated ${t.toFixed(1)}s, goals=${goals}, final score ${match.score[0]}-${match.score[1]}, human shots=${shots}, possession changes=${steals}`);

// ---- Shooting: a corner shot past an out-of-position keeper must score ----
const m2 = makeMatch(['2-2-1', '2-2-1']);
m2.phase = 'play';
{
  const gk = m2.players.find((p) => p.team === 1 && p.role === 'GK');
  gk.x = 1224;
  gk.y = 470; // keeper hugging the bottom post
  const fw = m2.players.find((p) => p.team === 0 && p.role === 'FW');
  m2.ball.owner = fw;
  m2.ball.x = 950;
  m2.ball.y = 408;
  let scored = false;
  kickBall(m2, fw, 1240, 360, 700); // top corner
  for (let i = 0; i < 120; i++) {
    stepBall(m2, dt, (team) => {
      scored = true;
      goalScored(m2, team, null);
    });
    if (scored) break;
  }
  check('a corner shot past an out-of-position keeper scores', scored);
  check('score is 1-0 after the shot', m2.score[0] === 1 && m2.score[1] === 0);
}

// ---- Spot-kicks vs a set keeper: some must beat him (not a 100% wall) ----
{
  let goals = 0;
  for (let k = 0; k < 20; k++) {
    const m = makeMatch(['2-2-1', '2-2-1']);
    m.rng = mulberry32(5000 + k * 7919); // independent draws per kick
    m.phase = 'play';
    const fw = m.players.find((p) => p.team === 0 && p.role === 'FW');
    m.ball.owner = fw;
    m.ball.x = 980;
    m.ball.y = 408;
    const corner = k % 2 === 0 ? 358 : 458;
    let scored = false;
    kickBall(m, fw, 1240, corner, 700);
    for (let i = 0; i < 240; i++) {
      const gk = m.players.find((p) => p.team === 1 && p.role === 'GK');
      stepAI(m, gk, dt, null);
      stepBall(m, dt, (team) => {
        scored = true;
        goalScored(m, team, null);
      });
      stepPossession(m);
      if (scored || m.ball.owner) break;
    }
    if (scored) goals += 1;
  }
  console.log(`  spot-kicks vs set keeper: ${goals}/20 scored`);
  check('at least 3 of 20 placed spot-kicks beat the keeper', goals >= 3);
}

// ---- Shootout simulation: human shoots on target, keeper dives ----
const s = makeShootout();
startShootout(s);
const sinput = fakeInput();
let steps = 0;
while (s.phase !== 'done' && steps < 20000) {
  // Decide this frame's inputs BEFORE stepping.
  if (s.phase === 'aim' && s.turn === 'shoot') {
    sinput.mouse.x = 1220;
    sinput.mouse.y = 360; // top corner
    sinput.mouse.clicked = true;
  }
  if (s.phase === 'aim' && s.turn === 'keep') {
    sinput.pressed.add('Space'); // dive as keeper
  }
  stepShootout(s, sinput, dt);
  sinput.endFrame();
  steps += 1;
}
check('shootout reaches done', s.phase === 'done');
check('shootout played 10 kicks', s.kicks.length === 10);
check('shootout has a result', ['win', 'lose', 'draw'].includes(s.result));
console.log(`  shootout score ${s.score[0]}-${s.score[1]} (${s.result}), kicks=${s.kicks.map((k) => (k.scored ? 'G' : 'x')).join('')}`);

console.log(failures === 0 ? 'ALL SIMULATION CHECKS PASSED' : `${failures} CHECKS FAILED`);
process.exit(failures === 0 ? 0 : 1);
