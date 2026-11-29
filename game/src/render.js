// Everything the eye sees: the dusk colosseum, two vector-drawn fighters with distinct
// silhouettes, hit sparks and dust, the HUD, and the title / pause / match-over screens.
// The renderer only reads the world; it never changes it. Its clock is the world's step
// count, so a staged screenshot renders the same frame every time.

import { FIELD, FONT, FONT_DISPLAY, FIGHTERS, PALETTE, STEP } from './config.js';
import { attackMove } from './fighter.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_KO, PHASE_OVER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

function limb(ctx, x0, y0, x1, y1, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function poly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, colour, font, align, outline) {
  ctx.font = `${size}px ${font || FONT}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 8);
    ctx.strokeStyle = outline;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

function drawStage(ctx, time, random) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Moon and its glow.
  circle(ctx, 1060, 110, 90, PALETTE.moonGlow);
  circle(ctx, 1060, 110, 52, PALETTE.moon);
  ctx.fillStyle = 'rgba(200, 180, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(1044, 98, 9, 0, Math.PI * 2);
  ctx.arc(1076, 122, 6, 0, Math.PI * 2);
  ctx.fill();
  // Stars.
  ctx.fillStyle = 'rgba(245, 239, 224, 0.7)';
  for (let i = 0; i < 40; i += 1) {
    const sx = ((i * 317) % 1240) + 20;
    const sy = ((i * 173) % 220) + 12;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // Distant colosseum arches.
  ctx.fillStyle = '#2c2138';
  for (let i = 0; i < 7; i += 1) {
    const ax = 60 + i * 180;
    ctx.fillRect(ax, 380, 120, 260);
    ctx.beginPath();
    ctx.arc(ax + 60, 380, 60, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.skyHorizon;
    ctx.beginPath();
    ctx.arc(ax + 60, 420, 34, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(ax + 26, 420, 68, 220);
    ctx.fillStyle = '#2c2138';
  }
  // Crowd balcony: bobbing heads behind the pillars.
  ctx.fillStyle = PALETTE.crowd;
  for (let i = 0; i < 26; i += 1) {
    const cx = 40 + i * 48;
    const bob = Math.sin(time * 2.2 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.arc(cx, 508 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 15, 520 + bob, 30, 26);
  }
  // Stone pillars.
  for (const px of [96, 1184]) {
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(px - 46, 250, 92, 390);
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(px - 38, 258, 76, 374);
    ctx.fillStyle = PALETTE.stoneLight;
    ctx.fillRect(px - 52, 238, 104, 26);
    ctx.fillRect(px - 52, 614, 104, 26);
  }
  // Banners on the pillars.
  for (const [bx, colour] of [[150, PALETTE.bannerRed], [1130, PALETTE.bannerGold]]) {
    ctx.fillStyle = colour;
    ctx.fillRect(bx - 24, 300, 48, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 24, 450);
    ctx.lineTo(bx, 424);
    ctx.lineTo(bx + 24, 450);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bx < 640 ? 'K' : 'B', bx, 360);
  }
  // Floor.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.floorLine;
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect(40 + i * 106, FIELD.groundY + 18, 70, 4);
    ctx.fillRect(70 + i * 106, FIELD.groundY + 48, 50, 4);
  }
  ctx.fillStyle = PALETTE.stoneLight;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // Torches with flickering flames.
  for (const tx of [210, 1070]) {
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(tx - 5, 560, 10, 80);
    const flick = Math.sin(time * 9 + tx) * 0.5 + Math.sin(time * 23 + tx * 2) * 0.5;
    const flameH = 34 + flick * 5;
    ctx.fillStyle = PALETTE.torchFlame;
    ctx.beginPath();
    ctx.moveTo(tx, 560 - flameH);
    ctx.quadraticCurveTo(tx + 13, 560 - flameH * 0.5, tx + 6, 560);
    ctx.quadraticCurveTo(tx - 6, 560, tx - 13, 560 - flameH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.torchCore;
    ctx.beginPath();
    ctx.arc(tx, 560 - flameH * 0.35, 7 + flick, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(tx, 548, 4, tx, 548, 90);
    glow.addColorStop(0, 'rgba(255, 154, 42, 0.28)');
    glow.addColorStop(1, 'rgba(255, 154, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(tx - 90, 458, 180, 180);
  }
  void random;
}

/** Draw one fighter at its world position, facing right in local space. */
function drawFighter(ctx, f, time) {
  const def = FIGHTERS[f.index];
  const isKira = f.index === 0;
  const body = isKira ? PALETTE.kira : PALETTE.bram;
  const bright = isKira ? PALETTE.kiraBright : PALETTE.bramBright;
  const dark = isKira ? PALETTE.kiraDark : PALETTE.bramDark;
  const skin = isKira ? PALETTE.kiraSkin : PALETTE.bramSkin;
  const bob = Math.sin(time * 3 + f.index * 2.4) * 2;
  const walkSwing = Math.sin(f.stateT * 0.55) * 10;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, f.def.width * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat on the ground.
    ctx.translate(-f.def.height * 0.42, -14);
    ctx.rotate(0.06);
    limb(ctx, -30, 0, 30, 0, 26, dark);
    circle(ctx, 46, -6, 13, skin);
    ctx.fillStyle = body;
    ctx.fillRect(-34, -26, 70, 26);
    ctx.restore();
    return;
  }

  const crouched = f.state === 'crouch' || f.state === 'block' || f.state === 'blockstun';
  const lean = f.state === 'hit' ? -0.22 : f.state === 'win' ? 0.08 : 0;
  const hipY = crouched ? -f.def.height * 0.52 : -f.def.height * 0.56 + bob * 0.4;
  const headY = crouched ? -f.def.height * 0.78 : -f.def.height * 0.88 + bob;
  const shoulderY = crouched ? -f.def.height * 0.66 : -f.def.height * 0.76 + bob;

  ctx.rotate(lean);

  // Legs.
  const legSpread = f.state === 'walk' ? walkSwing : f.state === 'jump' ? 14 : 8;
  const legLen = f.def.height * 0.56;
  limb(ctx, 0, hipY, -legSpread - 4, 0, 13, dark);
  limb(ctx, 0, hipY, legSpread + 4, 0, 13, dark);
  // Feet.
  ctx.fillStyle = dark;
  ctx.fillRect(-legSpread - 12, -7, 18, 8);
  ctx.fillRect(legSpread - 6, -7, 18, 8);

  // Torso.
  poly(ctx, [[-16, hipY], [16, hipY], [20, shoulderY + 8], [-20, shoulderY + 8]], body);
  ctx.fillStyle = bright;
  ctx.fillRect(-20, shoulderY + 8, 40, 6);

  // Head.
  circle(ctx, 4, headY, 14, skin);
  if (isKira) {
    // Spiky hair and headband with tails.
    poly(ctx, [[-10, headY - 8], [2, headY - 26], [8, headY - 12], [16, headY - 22], [18, headY - 6], [4, headY - 12]], dark);
    ctx.fillStyle = PALETTE.kiraBright;
    ctx.fillRect(-10, headY - 12, 28, 5);
    limb(ctx, -8, headY - 8, -26, headY + 2 + Math.sin(time * 4) * 3, 3, PALETTE.kiraBright);
    limb(ctx, -8, headY - 8, -24, headY + 12 + Math.cos(time * 3.4) * 3, 3, PALETTE.kiraBright);
  } else {
    // Horned helm.
    poly(ctx, [[-10, headY - 10], [4, headY - 24], [18, headY - 10], [4, headY - 6]], PALETTE.bramSteel);
    limb(ctx, -8, headY - 12, -22, headY - 24, 5, PALETTE.bramSteel);
    limb(ctx, 16, headY - 12, 30, headY - 24, 5, PALETTE.bramSteel);
    ctx.fillStyle = PALETTE.bramDark;
    ctx.fillRect(-2, headY - 4, 12, 4);
  }

  // Arms and weapon, by pose.
  const move = attackMove(f);
  const armY = shoulderY + 4;
  if (f.state === 'block' || f.state === 'blockstun') {
    // Guard crossed in front, with a glint.
    limb(ctx, -6, armY, 26, armY + 6, 11, skin);
    limb(ctx, 6, armY + 2, 30, armY - 12, 11, skin);
    ctx.strokeStyle = PALETTE.sparkBlock;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(30, armY - 4, 16, -1.2, 1.2);
    ctx.stroke();
  } else if (move === 'jab') {
    const extend = Math.min(1, Math.max(0, (f.stateT - f.def.jab.startup + 1) / 2));
    limb(ctx, -6, armY, 10, armY + 8, 11, skin);
    limb(ctx, 6, armY, 6 + 52 * extend, armY - 2, 11, skin);
    circle(ctx, 6 + 52 * extend, armY - 2, 7, skin);
  } else if (move === 'kick') {
    const extend = Math.min(1, Math.max(0, (f.stateT - f.def.kick.startup + 1) / 3));
    limb(ctx, -6, armY, 12, armY + 8, 11, skin);
    limb(ctx, 6, armY + 2, 26, armY - 10, 11, skin);
    // Extended leg.
    limb(ctx, 0, hipY + 6, 14 + 78 * extend, hipY - 6, 14, dark);
    ctx.fillStyle = dark;
    ctx.fillRect(10 + 78 * extend, hipY - 12, 16, 9);
  } else if (move === 'special') {
    const glow = f.stateT >= f.def.special.startup - 2;
    limb(ctx, -6, armY, 14, armY + 10, 11, skin);
    limb(ctx, 6, armY, 34, armY - 4, 11, skin);
    if (glow) {
      circle(ctx, 44, armY - 4, 12 + Math.sin(time * 20) * 2, isKira ? '#ff7a2a' : '#7ec8ff');
      circle(ctx, 44, armY - 4, 6, '#ffffff');
    }
  } else if (f.state === 'win') {
    // Raised fist.
    limb(ctx, -6, armY, -14, armY + 10, 11, skin);
    limb(ctx, 6, armY, 16, armY - 34, 11, skin);
    circle(ctx, 16, armY - 38, 7, skin);
  } else {
    // Guard.
    const guardBob = Math.sin(time * 3 + f.index) * 2;
    limb(ctx, -6, armY, 16, armY + 6 + guardBob, 10, skin);
    limb(ctx, 6, armY + 2, 22, armY - 12 + guardBob, 10, skin);
  }

  // Weapon in hand.
  if (isKira) {
    const wx = move === 'jab' ? 60 : move === 'kick' ? 30 : 26;
    const wy = armY - 2;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(move === 'jab' ? -0.5 : -0.9);
    limb(ctx, 0, 0, 0, -46, 5, PALETTE.kiraBlade);
    limb(ctx, 0, 0, 0, 10, 6, dark);
    ctx.restore();
  } else {
    const wx = move === 'kick' ? 34 : 28;
    const wy = armY - 2;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(move === 'jab' ? -0.4 : -1.1);
    limb(ctx, 0, 0, 0, -34, 7, '#6b4a2a');
    ctx.fillStyle = PALETTE.bramSteel;
    ctx.fillRect(-14, -58, 28, 22);
    ctx.restore();
  }

  ctx.restore();
}

function drawHitFlash(ctx, world) {
  if (world.hitstop <= 0 || !world.lastHit) return;
  const { x, y, blocked } = world.lastHit;
  const colour = blocked ? PALETTE.sparkBlock : PALETTE.sparkHit;
  const r = 26 + world.hitstop * 3;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * r * 0.35, y + Math.sin(angle) * r * 0.35);
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    ctx.stroke();
  }
  circle(ctx, x, y, 10, '#ffffff');
  circle(ctx, x, y, 16, colour);
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, p.colour);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, p.x, p.y, p.size * 0.45, '#ffffff');
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.colour;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    } else {
      circle(ctx, p.x, p.y, p.size * (p.kind === 'dust' ? (1 + p.age) : 1), p.colour);
    }
  }
  ctx.globalAlpha = 1;
  for (const t of particles.texts) {
    const alpha = Math.max(0, 1 - t.age / t.life);
    ctx.globalAlpha = alpha;
    text(ctx, t.text, t.x, t.y, t.size, t.colour, FONT_DISPLAY, 'center', '#241a12');
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  // Health bars.
  const barW = 470;
  const barH = 26;
  const y = 34;
  for (const [f, x, flip] of [[a, 60, false], [b, 750, true]]) {
    ctx.fillStyle = 'rgba(10, 8, 14, 0.75)';
    ctx.fillRect(x - 4, y - 4, barW + 8, barH + 8);
    const ratio = Math.max(0, f.hp / 100);
    const fillW = barW * ratio;
    const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
    grad.addColorStop(0, PALETTE.healthLow);
    grad.addColorStop(1, PALETTE.healthFull);
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + barW - fillW, y, fillW, barH);
    else ctx.fillRect(x, y, fillW, barH);
    // Ghost of lost health.
    ctx.fillStyle = 'rgba(230, 57, 70, 0.35)';
    if (flip) ctx.fillRect(x, y, barW - fillW, barH);
    else ctx.fillRect(x + fillW, y, barW - fillW, barH);
    // Meter bar.
    const meterW = barW * 0.8;
    const meterRatio = f.meter / 100;
    ctx.fillStyle = 'rgba(10, 8, 14, 0.75)';
    ctx.fillRect(x - 2, y + barH + 8, meterW + 4, 12);
    ctx.fillStyle = f.meter >= 50 ? PALETTE.meterFull : PALETTE.meter;
    if (flip) ctx.fillRect(x + meterW - meterW * meterRatio, y + barH + 10, meterW * meterRatio, 8);
    else ctx.fillRect(x, y + barH + 10, meterW * meterRatio, 8);
    // Name and round pips.
    text(ctx, FIGHTERS[f.index].name, flip ? x + barW : x, y - 16, 22, PALETTE.text, FONT_DISPLAY, flip ? 'right' : 'left');
    for (let i = 0; i < 2; i += 1) {
      const px = flip ? x + barW - 14 - i * 26 : x + 14 + i * 26;
      circle(ctx, px, y + barH + 34, 8, i < f.wins ? PALETTE.bannerGold : 'rgba(245, 239, 224, 0.25)');
      ctx.strokeStyle = PALETTE.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, y + barH + 34, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Timer.
  circle(ctx, 640, 52, 34, 'rgba(10, 8, 14, 0.8)');
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, String(Math.max(0, Math.ceil(world.timer))), 640, 54, 30, PALETTE.text, FONT_DISPLAY);
  text(ctx, `ROUND ${world.round}`, 640, 108, 16, PALETTE.muted, FONT, 'center');
}

function drawAnnouncement(ctx, world) {
  const a = world.announce;
  if (!a || a.age >= a.life) return;
  const pop = a.age < 0.18 ? 0.6 + (a.age / 0.18) * 0.4 : 1;
  const fade = a.age > a.life - 0.25 ? Math.max(0, (a.life - a.age) / 0.25) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(640, 300);
  ctx.scale(pop, pop);
  text(ctx, a.main, 0, 0, 84, PALETTE.text, FONT_DISPLAY, 'center', '#241a12');
  if (a.sub) text(ctx, a.sub, 0, 62, 24, PALETTE.muted, FONT, 'center');
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(12, 8, 20, 0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // The two fighters, bright on top of the dimmed stage, posed for the cover.
  for (const f of world.fighters) drawFighter(ctx, f, time);
  // Logo.
  const grad = ctx.createLinearGradient(0, 120, 0, 230);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.5, '#f4842c');
  grad.addColorStop(1, '#e63946');
  ctx.font = `92px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#241a12';
  ctx.strokeText('EMBERFIST', 640, 168);
  ctx.fillStyle = grad;
  ctx.fillText('EMBERFIST', 640, 168);
  text(ctx, 'DUEL OF THE TWIN FLAMES', 640, 226, 26, PALETTE.text, FONT, 'center');
  // Fighter cards.
  for (const [i, fx] of [[0, 330], [1, 950]]) {
    const f = world.fighters[i];
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(fx - 170, 280, 340, 150);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(fx - 170, 280, 340, 150);
    text(ctx, FIGHTERS[i].name, fx, 312, 34, PALETTE.text, FONT_DISPLAY);
    text(ctx, FIGHTERS[i].title, fx, 344, 18, PALETTE.muted, FONT);
    text(ctx, i === 0 ? 'Fast · Ember Blade' : 'Heavy · Stone Hammer', fx, 372, 16, PALETTE.text, FONT);
    text(ctx, i === 0 ? 'A D move · W jump · S block' : '← → move · ↑ jump · ↓ block', fx, 398, 15, PALETTE.muted, FONT);
    text(ctx, i === 0 ? 'F jab · G kick · H fireball' : 'J jab · K kick · L shockwave', fx, 420, 15, PALETTE.muted, FONT);
    void f;
  }
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO FIGHT', 640, 480, 26, PALETTE.text, FONT_DISPLAY, 'center');
  text(ctx, 'Best of 3 rounds · 60 seconds · First to 2 round wins', 640, 520, 18, PALETTE.muted, FONT, 'center');
  text(ctx, 'P pause · M mute · R rematch', 640, 548, 16, PALETTE.muted, FONT, 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 8, 20, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', 640, 330, 64, PALETTE.text, FONT_DISPLAY, 'center', '#241a12');
  text(ctx, 'Press P to resume', 640, 390, 20, PALETTE.muted, FONT, 'center');
}

export function createRenderer(canvas) {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  return {
    draw(world, screen) {
      const time = world.stepCount * STEP;
      ctx.save();
      // Screen shake, deterministic from the step count.
      if (world.shake > 0.5) {
        const mag = world.shake * 0.55;
        const sx = Math.sin(world.stepCount * 2.7) * mag;
        const sy = Math.cos(world.stepCount * 3.1) * mag * 0.7;
        ctx.translate(sx, sy);
      }
      drawStage(ctx, time, world.random);
      for (const f of world.fighters) drawFighter(ctx, f, time);
      drawProjectiles(ctx, world);
      drawParticles(ctx, world.particles);
      drawHitFlash(ctx, world);
      ctx.restore();

      if (screen !== SCREEN_TITLE) drawHud(ctx, world);
      if (world.phase === PHASE_INTRO || world.phase === PHASE_FIGHT || world.phase === PHASE_KO) drawAnnouncement(ctx, world);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world, time);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      else if (screen === SCREEN_OVER) {
        ctx.fillStyle = 'rgba(12, 8, 20, 0.45)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        drawAnnouncement(ctx, world);
        text(ctx, 'Press Enter for a rematch', 640, 420, 22, PALETTE.text, FONT, 'center');
      }
    },
  };
}
