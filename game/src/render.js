// Harbor Derby — all canvas drawing: pitch, players, ball, scoreboard and
// every screen. Text is drawn large and high-contrast so it stays legible
// when a screenshot is shrunk to a contact sheet.

import {
  GOAL,
  PITCH,
  RATINGS,
  TEAMS,
  VIEW_H,
  VIEW_W,
  goalCenterY,
  pitchBottom,
  pitchCenterX,
  pitchCenterY,
  pitchLeft,
  pitchRight,
  pitchTop,
} from './config.js';
import { clamp, formatClock } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0b2e22');
  g.addColorStop(1, '#071f18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mow stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e57' : '#2a8f4e';
    ctx.fillRect(x + (w / 10) * i, y, w / 10, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 168), y + h / 2 - 148, 168, 296);
    ctx.strokeRect(Math.min(gx, gx + dir * 64), y + h / 2 - 84, 64, 168);
    ctx.beginPath();
    ctx.arc(gx + dir * 118, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const cx of [x, x + w]) {
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawGoals(ctx);
}

function drawGoals(ctx) {
  const cy = goalCenterY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? pitchLeft() : pitchRight();
    const dir = side === 0 ? -1 : 1;
    // Net box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(
      Math.min(gx, gx + dir * GOAL.depth),
      cy - GOAL.halfWidth,
      GOAL.depth,
      GOAL.halfWidth * 2,
    );
    // Netting.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const ny = cy - GOAL.halfWidth + (GOAL.halfWidth * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * GOAL.depth, ny);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, cy - GOAL.halfWidth - 3, 6, 6);
    ctx.fillRect(gx - 3, cy + GOAL.halfWidth - 3, 6, 6);
  }
}

export function drawBall(ctx, b) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 1, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawPlayer(ctx, p, controlled) {
  const team = TEAMS[p.team];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = team.trim;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Role tag under the player.
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(p.role, p.x, p.y + 27);
  if (controlled) {
    // The human's player: a gold ring and a name plate.
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    const label = `YOU · ${p.name}`;
    const tw = ctx.measureText(label).width;
    rr(ctx, p.x - tw / 2 - 7, p.y - 42, tw + 14, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.fillText(label, p.x, p.y - 32);
  }
  if (p.stumble > 0) {
    ctx.fillStyle = '#ffd54a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('✦', p.x, p.y - 26);
  }
}

export function drawScoreboard(ctx, match, label) {
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(4,26,19,0.92)';
  rr(ctx, cx - 330, 10, 660, 52, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  rr(ctx, cx - 330, 10, 660, 52, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Home team, left.
  ctx.fillStyle = TEAMS[0].color;
  rr(ctx, cx - 322, 18, 42, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(TEAMS[0].short, cx - 301, 37);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[0].name, cx - 258, 37);
  // Away team, right.
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].name, cx + 258, 37);
  ctx.fillStyle = TEAMS[1].color;
  rr(ctx, cx + 280, 18, 42, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(TEAMS[1].short, cx + 301, 37);
  // Score, big in the middle.
  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]} – ${match.score[1]}`, cx, 34);
  // Clock and phase label under the score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  const clock = label ?? formatClock(match.clock);
  ctx.fillText(clock, cx, 54);
}

export function drawHintBar(ctx, text) {
  ctx.fillStyle = 'rgba(4,26,19,0.85)';
  ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
  ctx.fillStyle = '#cfe8d8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 17);
}

export function drawCenterMessage(ctx, title, sub) {
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(4,26,19,0.88)';
  rr(ctx, cx - 320, 300, 640, 108, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd54a';
  ctx.lineWidth = 2;
  rr(ctx, cx - 320, 300, 640, 108, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(title, cx, 340);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(sub, cx, 378);
  }
}

function drawButton(ctx, x, y, w, h, label, sub, hovered) {
  ctx.fillStyle = hovered ? '#ffd54a' : 'rgba(255,255,255,0.94)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#b8860b' : 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0b2e22';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(label, x + w / 2, sub ? y + h / 2 - 12 : y + h / 2);
  if (sub) {
    ctx.fillStyle = '#33544a';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 16);
  }
}

export function drawMenu(ctx, state) {
  drawBackdrop(ctx);
  drawPitch(ctx);
  // Ghost players in formation behind the menu card.
  for (const p of state.match.players) {
    ctx.globalAlpha = 0.55;
    drawPlayer(ctx, p, false);
  }
  ctx.globalAlpha = 1;
  drawBall(ctx, state.match.ball);

  ctx.fillStyle = 'rgba(4,26,19,0.82)';
  rr(ctx, 290, 96, 700, 150, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('HARBOR DERBY', 640, 152);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Lantern Cup · 5-a-side soccer under the harbour lights', 640, 196);
  ctx.fillStyle = '#8ff0e2';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Harbor Lights  vs  Ember Rovers', 640, 224);

  const buttons = [
    { id: 'match', label: '▶  KICK OFF', sub: '2-minute match · you control Harbor Lights', y: 286 },
    { id: 'shootout', label: '⚽  PENALTY SHOOTOUT', sub: '5 kicks each · aim, dive, decide it', y: 366 },
    { id: 'tactics', label: '▦  TACTICS BOARD', sub: 'formations, line-ups and team ratings', y: 446 },
  ];
  const m = state.input.mouse;
  for (const b of buttons) {
    const hovered = m.x >= 440 && m.x <= 840 && m.y >= b.y && m.y <= b.y + 62;
    drawButton(ctx, 440, b.y, 400, 62, b.label, b.sub, hovered);
    b.hovered = hovered;
  }
  state.menuButtons = buttons;

  ctx.fillStyle = 'rgba(4,26,19,0.72)';
  ctx.fillRect(0, 540, 1280, 56);
  ctx.fillStyle = '#cfe8d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Move: WASD / arrows · Shoot: Space · Pass: K or click to a spot · M: mute', 640, 556);
  ctx.fillText('First to the final whistle wins — a draw goes to the shootout from the menu.', 640, 582);
  drawScoreboard(ctx, state.match, '02:00 · KICK-OFF');
}

export function drawTactics(ctx, state) {
  drawBackdrop(ctx);
  drawPitch(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Formation buttons for Harbor Lights.
  const m = state.input.mouse;
  const forms = Object.keys(state.formations);
  state.tacticButtons = [];
  forms.forEach((key, i) => {
    const x = 300 + i * 230;
    const active = state.formationKeys[0] === key;
    ctx.fillStyle = active ? '#ffd54a' : 'rgba(255,255,255,0.9)';
    rr(ctx, x, 84, 210, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#0b2e22';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(state.formations[key].label, x + 105, 106);
    const hovered = m.x >= x && m.x <= x + 210 && m.y >= 84 && m.y <= 128;
    state.tacticButtons.push({ key, x, y: 84, w: 210, h: 44, hovered });
  });
  ctx.fillStyle = '#cfe8d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Harbor Lights formation — the away side mirrors it', 640, 148);

  // Both teams in their spots, with names.
  for (const p of state.match.players) {
    drawPlayer(ctx, p, false);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(p.name, p.x, p.y + 42);
  }
  drawBall(ctx, state.match.ball);

  // Ratings panel, sitting over the bottom of the pitch clear of the
  // players' name plates.
  ctx.fillStyle = 'rgba(4,26,19,0.9)';
  rr(ctx, 40, 640, 1200, 84, 14);
  ctx.fill();
  for (let t = 0; t < 2; t++) {
    const x0 = 80 + t * 620;
    ctx.textAlign = 'left';
    ctx.fillStyle = TEAMS[t].color;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(TEAMS[t].name, x0, 662);
    const r = RATINGS[t];
    const bars = [
      ['Attack', r.attack],
      ['Midfield', r.midfield],
      ['Defence', r.defence],
      ['Pace', r.pace],
    ];
    bars.forEach((pair, i) => {
      const bx = x0 + i * 140;
      ctx.fillStyle = '#ffffff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(pair[0], bx, 688);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      rr(ctx, bx, 696, 120, 10, 5);
      ctx.fill();
      ctx.fillStyle = TEAMS[t].color;
      rr(ctx, bx, 696, (120 * pair[1]) / 99, 10, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(String(pair[1]), bx + 126, 702);
    });
  }
  drawButton(ctx, 520, 736, 240, 44, '←  BACK TO MENU', null, false);
  state.backButton = { x: 520, y: 736, w: 240, h: 44 };
  drawScoreboard(ctx, state.match, 'TACTICS');
}

export function drawShootout(ctx, s, state) {
  drawBackdrop(ctx);
  drawPitch(ctx);
  const cy = goalCenterY();
  const gx = pitchRight();
  // Penalty spot and arc (the arc bulges away from the goal).
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(gx - 300, cy, 110, Math.PI * 0.58, Math.PI * 1.42);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(gx - 300, cy + 40, 5, 0, Math.PI * 2);
  ctx.fill();

  // The kicker (Harbor) or the away kicker, and the keeper.
  const shootingHome = s.turn === 'shoot';
  const kicker = {
    x: gx - 300,
    y: cy + 40,
    team: shootingHome ? 0 : 1,
    number: 9,
    role: 'FW',
    name: shootingHome ? 'Reyes' : 'Diallo',
    stumble: 0,
  };
  drawPlayer(ctx, kicker, shootingHome);
  const keeper = {
    x: s.keeperX,
    y: s.keeperY,
    team: shootingHome ? 1 : 0,
    number: 1,
    role: 'GK',
    name: shootingHome ? 'Voss' : 'Marlow',
    stumble: 0,
  };
  drawPlayer(ctx, keeper, !shootingHome);

  if (s.phase === 'aim' && s.turn === 'shoot') {
    // Aim target.
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.aim.x, s.aim.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.aim.x - 22, s.aim.y);
    ctx.lineTo(s.aim.x + 22, s.aim.y);
    ctx.moveTo(s.aim.x, s.aim.y - 22);
    ctx.lineTo(s.aim.x, s.aim.y + 22);
    ctx.stroke();
  }
  drawBall(ctx, s.ball);

  // Kick dots, top centre: one row per team, in kick order.
  ctx.fillStyle = 'rgba(4,26,19,0.92)';
  rr(ctx, 440, 84, 400, 78, 12);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PENALTY SHOOTOUT', 640, 102);
  // Dots per team, in kick order.
  const dots = (team, y) => {
    const teamKicks = s.kicks.filter((k) => k.team === team);
    for (let i = 0; i < 5; i++) {
      const k = teamKicks[i];
      ctx.beginPath();
      ctx.arc(540 + i * 26, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = k ? (k.scored ? '#37d67a' : '#e5484d') : 'rgba(255,255,255,0.35)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };
  ctx.fillStyle = TEAMS[0].color;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HAR', 480, 126);
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillText('EMB', 480, 148);
  dots(0, 126);
  dots(1, 148);

  // Scoreboard shows the shootout score.
  const fake = { score: s.score, clock: 0 };
  drawScoreboard(ctx, fake, `SHOOTOUT · ROUND ${Math.min(s.round, 5)}/5`);
  if (s.phase === 'done') {
    const title =
      s.result === 'win' ? 'HARBOR LIGHTS WIN!' : s.result === 'lose' ? 'EMBER ROVERS WIN' : 'DEAD LEVEL';
    drawCenterMessage(ctx, title, `${s.score[0]} – ${s.score[1]} after five kicks each · press R for a rematch`);
  } else if (s.phase === 'result') {
    drawCenterMessage(ctx, s.message, '');
  } else {
    drawHintBar(ctx, s.message);
  }
  void state;
}

export function drawFulltime(ctx, match) {
  const [a, b] = match.score;
  const title = a > b ? 'HARBOR LIGHTS WIN!' : a < b ? 'EMBER ROVERS WIN' : 'IT ENDS LEVEL';
  drawCenterMessage(
    ctx,
    'FULL TIME',
    `${TEAMS[0].name} ${a} – ${b} ${TEAMS[1].name} · ${title}`,
  );
  // Scorers list.
  ctx.fillStyle = 'rgba(4,26,19,0.88)';
  rr(ctx, 440, 428, 400, 110, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('GOALSCORERS', 640, 452);
  ctx.font = '16px system-ui, sans-serif';
  const home = match.scorers[0].length ? match.scorers[0].join(', ') : '—';
  const away = match.scorers[1].length ? match.scorers[1].join(', ') : '—';
  ctx.fillText(`HAR: ${home}`, 640, 480);
  ctx.fillText(`EMB: ${away}`, 640, 506);
}

export function clampView(v) {
  return clamp(v, 0, VIEW_H);
}
