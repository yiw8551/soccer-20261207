// Harbor Derby — pitch, teams, formations and tuning.
// Everything the rest of the game needs to know about the world lives here,
// so a balance change is one number in one place.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The scoreboard strip across the top; the pitch sits below it.
export const HUD_H = 72;
export const PITCH = {
  x: 40,
  y: HUD_H + 16,
  w: 1200,
  h: 640,
};
export const GOAL = { halfWidth: 62, depth: 26 };
export const BALL_R = 9;
export const PLAYER_R = 15;
export const PLAYER_SPEED = 248;
export const BALL_FRICTION = 0.4; // per second, exponential decay
export const MATCH_SECONDS = 120; // a 2:00 match
export const SHOOTOUT_KICKS = 5;

// Two original clubs. Harbor Lights (teal, home, attacks right) against
// Ember Rovers (ember orange, away, attacks left).
export const TEAMS = [
  {
    id: 0,
    name: 'Harbor Lights',
    short: 'HAR',
    color: '#17b8a4',
    dark: '#0d7a6d',
    light: '#8ff0e2',
    kit: '#17b8a4',
    trim: '#ffffff',
    attackDir: 1,
  },
  {
    id: 1,
    name: 'Ember Rovers',
    short: 'EMB',
    color: '#ef5b2e',
    dark: '#a83a17',
    light: '#ffb08a',
    kit: '#ef5b2e',
    trim: '#ffe9d6',
    attackDir: -1,
  },
];

// 5-a-side formations: home spots as fractions of the pitch, measured from
// the team's own goal (x = 0) towards the opponent's goal (x = 1), so the
// same table serves both ends after mirroring. Roles: GK, DF, DF, MF, FW.
export const FORMATIONS = {
  '2-2-1': {
    label: '2-2-1 Balanced',
    spots: [
      [0.05, 0.5],
      [0.28, 0.26],
      [0.28, 0.74],
      [0.55, 0.32],
      [0.55, 0.68],
    ],
  },
  '1-3-1': {
    label: '1-3-1 Attack',
    spots: [
      [0.05, 0.5],
      [0.3, 0.5],
      [0.55, 0.22],
      [0.55, 0.78],
      [0.78, 0.5],
    ],
  },
  '3-1-1': {
    label: '3-1-1 Shield',
    spots: [
      [0.05, 0.5],
      [0.26, 0.2],
      [0.26, 0.5],
      [0.26, 0.8],
      [0.72, 0.5],
    ],
  },
};

export const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

// Team ratings shown on the tactics board (out of 99).
export const RATINGS = [
  { attack: 82, midfield: 78, defence: 76, pace: 84 },
  { attack: 79, midfield: 81, defence: 80, pace: 77 },
];

// Squad names, invented for this game.
export const SQUADS = [
  ['Marlow', 'Kestrel', 'Finnan', 'Okafor', 'Reyes'],
  ['Voss', 'Hale', 'Petrov', 'Nakamura', 'Diallo'],
];

export function pitchLeft() {
  return PITCH.x;
}
export function pitchRight() {
  return PITCH.x + PITCH.w;
}
export function pitchTop() {
  return PITCH.y;
}
export function pitchBottom() {
  return PITCH.y + PITCH.h;
}
export function pitchCenterX() {
  return PITCH.x + PITCH.w / 2;
}
export function pitchCenterY() {
  return PITCH.y + PITCH.h / 2;
}
export function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}
