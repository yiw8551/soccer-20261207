// Harbor Derby — game bootstrap and screen machine.
// Screens: menu → match | shootout | tactics. A match runs 2:00 and ends at
// the whistle with a full-time card; a shootout runs five kicks each. The
// URL query ?shot=start|play|shootout|end freezes a staged scene for the
// screenshots; without it the game is live. No network request is ever made.

import { FORMATIONS, VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeMatch, resetPositions, placeFormation, stepBall, stepMatchClock, stepPossession, goalScored } from './world.js';
import { controlledPlayer, stepAI, stepHuman } from './ai.js';
import { makeShootout, startShootout, stepShootout } from './shootout.js';
import { stageFor } from './shots.js';
import {
  drawBackdrop,
  drawBall,
  drawCenterMessage,
  drawFulltime,
  drawHintBar,
  drawMenu,
  drawPitch,
  drawPlayer,
  drawScoreboard,
  drawShootout,
  drawTactics,
} from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const app = {
  screen: 'menu',
  match: makeMatch(['2-2-1', '2-2-1']),
  shootout: makeShootout(),
  formationKeys: ['2-2-1', '2-2-1'],
  formations: FORMATIONS,
  input,
  menuButtons: [],
  tacticButtons: [],
  backButton: null,
  frozen: false,
  controlled: null,
  over: false,
};

function startMatch() {
  app.match = makeMatch(app.formationKeys);
  app.screen = 'match';
  app.over = false;
  audio.unlock();
  audio.whistle(false);
}

function startShootoutMode() {
  app.shootout = makeShootout();
  startShootout(app.shootout);
  app.screen = 'shootout';
  app.over = false;
  audio.unlock();
  audio.click();
}

function openTactics() {
  app.match = makeMatch(app.formationKeys);
  placeFormation(app.match);
  app.screen = 'tactics';
  audio.click();
}

function applyFormation(key) {
  app.formationKeys = [key, app.formationKeys[1]];
  app.match = makeMatch(app.formationKeys);
  placeFormation(app.match);
  audio.click();
}

function onMatchEvent(kind, team) {
  if (kind === 'goal') {
    audio.goal();
  } else if (kind === 'fulltime') {
    audio.whistle(true);
    app.over = true;
  }
}

function clickInside(b) {
  const m = input.mouse;
  return b && m.clicked && m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
}

function stepMenu() {
  if (input.mouse.clicked) {
    for (const b of app.menuButtons) {
      if (clickInside({ x: 440, y: b.y, w: 400, h: 62 })) {
        if (b.id === 'match') startMatch();
        else if (b.id === 'shootout') startShootoutMode();
        else if (b.id === 'tactics') openTactics();
        break;
      }
    }
  }
  if (input.wasPressed('Digit1')) startMatch();
  if (input.wasPressed('Digit2')) startShootoutMode();
  if (input.wasPressed('Digit3')) openTactics();
}

function stepTactics() {
  if (input.mouse.clicked) {
    for (const b of app.tacticButtons) {
      if (clickInside(b)) {
        applyFormation(b.key);
        break;
      }
    }
    if (clickInside(app.backButton)) {
      app.screen = 'menu';
      audio.click();
    }
  }
  if (input.wasPressed('Escape')) app.screen = 'menu';
}

function stepMatch(dt) {
  const match = app.match;
  if (match.phase === 'fulltime') {
    if (input.wasPressed('KeyR')) startMatch();
    if (input.wasPressed('Escape')) app.screen = 'menu';
    return;
  }
  if (match.phase === 'play' || match.phase === 'kickoff') {
    app.controlled = stepHuman(match, input, dt);
    for (const p of match.players) stepAI(match, p, dt, app.controlled);
    stepBall(match, dt, (team) => goalScored(match, team, onMatchEvent));
    stepPossession(match);
  }
  stepMatchClock(match, dt, onMatchEvent);
  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (input.wasPressed('Escape')) app.screen = 'menu';
}

function stepShootoutScreen(dt) {
  const s = app.shootout;
  if (s.phase === 'done') {
    if (input.wasPressed('KeyR')) startShootoutMode();
    if (input.wasPressed('Escape')) app.screen = 'menu';
    return;
  }
  stepShootout(s, input, dt);
  if (input.wasPressed('Escape')) app.screen = 'menu';
}

function step(dt) {
  if (app.screen === 'menu') stepMenu();
  else if (app.screen === 'tactics') stepTactics();
  else if (app.screen === 'match') stepMatch(dt);
  else if (app.screen === 'shootout') stepShootoutScreen(dt);
}

function render() {
  drawBackdrop(ctx);
  if (app.screen === 'menu') {
    drawMenu(ctx, app);
  } else if (app.screen === 'tactics') {
    drawTactics(ctx, app);
  } else if (app.screen === 'match') {
    const match = app.match;
    drawPitch(ctx);
    for (const p of match.players) drawPlayer(ctx, p, p === app.controlled);
    drawBall(ctx, match.ball);
    drawScoreboard(ctx, match);
    if (match.phase === 'kickoff') {
      drawCenterMessage(ctx, 'KICK-OFF', 'Harbor Lights to start — first whistle blown');
    } else if (match.phase === 'goal') {
      drawCenterMessage(ctx, 'GOAL!', match.message.replace(/^GOAL! /, ''));
    } else if (match.phase === 'fulltime') {
      drawFulltime(ctx, match);
    } else if (match.messageT > 0) {
      drawHintBar(ctx, match.message);
    } else {
      drawHintBar(
        ctx,
        'Move: WASD / arrows · Shoot: Space · Pass: K or click to a spot · R: restart · Esc: menu · M: mute',
      );
    }
  } else if (app.screen === 'shootout') {
    drawShootout(ctx, app.shootout, app);
  }
}

// Staged screenshot scenes freeze the game before the first frame.
if (shot) {
  const staged = stageFor(shot, seed);
  app.screen = staged.screen;
  if (staged.match) {
    app.match = staged.match;
    app.controlled = controlledPlayer(app.match);
  }
  if (staged.shootout) app.shootout = staged.shootout;
  app.frozen = true;
  render();
} else {
  // Deep link: ?screen=tactics opens the tactics board directly.
  if (params.get('screen') === 'tactics') openTactics();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    render();
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Keep the page honest about what it loads: this game is static files only.
window.addEventListener('error', (event) => {
  document.getElementById('err').textContent = `Error: ${event.message}`;
});
