// EMBERFIST — Duel of the Twin Flames.
// Every tuning number and colour in one place. The arena is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640, leftWall: 56, rightWall: 1224 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Gravity, in pixels per second squared. */
export const GRAVITY = 2600;

/** A round lasts this long; on timeout the fighter with more health takes the round. */
export const ROUND_SECONDS = 60;

/** Rounds to win the match. */
export const ROUNDS_TO_WIN = 2;

/** Meter gained and spent. */
export const METER = { max: 100, onHitDealt: 9, onHitTaken: 6, onBlock: 3, specialCost: 50 };

/** Hitstop (frozen frames) per move, and the screen shake that comes with it. */
export const HITSTOP = { jab: 4, kick: 6, special: 8, ko: 14 };

/** Two fighters, two philosophies: Kira is fast and light, Bram is slow and heavy. */
export const FIGHTERS = [
  {
    name: 'KIRA',
    title: 'Ember Blade',
    speed: 430,
    jumpVelocity: -980,
    width: 70,
    height: 182,
    jab:   { startup: 4, active: 3, recovery: 8,  range: 78,  damage: 4, hitstun: 10, blockstun: 8,  push: 90,  hitstop: HITSTOP.jab },
    kick:  { startup: 8, active: 4, recovery: 14, range: 112, damage: 7, hitstun: 14, blockstun: 11, push: 170, hitstop: HITSTOP.kick },
    special: { startup: 14, active: 2, recovery: 20, range: 0, damage: 9, hitstun: 16, blockstun: 12, push: 220, hitstop: HITSTOP.special, projectileSpeed: 560, projectileSize: 26 },
  },
  {
    name: 'BRAM',
    title: 'Stone Bulwark',
    speed: 330,
    jumpVelocity: -900,
    width: 88,
    height: 192,
    jab:   { startup: 5, active: 3, recovery: 10, range: 82,  damage: 5, hitstun: 11, blockstun: 9,  push: 110, hitstop: HITSTOP.jab },
    kick:  { startup: 10, active: 5, recovery: 18, range: 122, damage: 9, hitstun: 16, blockstun: 13, push: 230, hitstop: HITSTOP.kick },
    special: { startup: 16, active: 2, recovery: 22, range: 0, damage: 11, hitstun: 18, blockstun: 14, push: 280, hitstop: HITSTOP.special, projectileSpeed: 480, projectileSize: 34 },
  },
];

export const PALETTE = {
  skyTop: '#160f2e',
  skyMid: '#4a1e4d',
  skyHorizon: '#c65d3b',
  moon: '#f5e9c8',
  moonGlow: 'rgba(245, 233, 200, 0.25)',
  stone: '#6b6258',
  stoneDark: '#453e36',
  stoneLight: '#8a7f70',
  floor: '#3a3129',
  floorLine: '#57493a',
  bannerRed: '#8e2f2f',
  bannerGold: '#c9a227',
  torchFlame: '#ff9a2a',
  torchCore: '#ffd23e',
  crowd: '#1c1420',
  kira: '#e63946',
  kiraBright: '#f4842c',
  kiraDark: '#7a1f2b',
  kiraSkin: '#f2c09a',
  kiraBlade: '#dfe8f2',
  bram: '#4a6fa5',
  bramBright: '#8fa3bf',
  bramDark: '#2c3e5c',
  bramSkin: '#d9a06b',
  bramSteel: '#b8c0cc',
  healthFull: '#ffd23e',
  healthLow: '#e63946',
  meter: '#39c2d7',
  meterFull: '#ffd23e',
  sparkHit: '#ffe066',
  sparkBlock: '#7ec8ff',
  text: '#f5efe0',
  textDark: '#241a12',
  muted: '#b8a88f',
  panel: 'rgba(20, 14, 26, 0.82)',
  panelEdge: '#c9a227',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Trebuchet MS", system-ui, sans-serif';
