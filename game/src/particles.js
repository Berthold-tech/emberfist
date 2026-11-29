// Particles and floating text: hit sparks, block glints, dust puffs, drifting embers and
// damage numbers. Purely cosmetic: nothing here changes the fight, so a shot can stage the
// same frame every time by stepping the world a fixed number of times.

import { FIELD } from './config.js';

export function createParticles(random) {
  return { list: [], texts: [], random };
}

function add(list, p) {
  if (list.length < 240) list.push(p);
}

/** A starburst of sparks where a hit landed. */
export function burstHit(particles, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = particles.random() * Math.PI * 2;
    const speed = 120 + particles.random() * 420;
    add(particles.list, {
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      life: 0.22 + particles.random() * 0.18, age: 0, size: 2 + particles.random() * 3, colour,
    });
  }
}

/** A small blue glint where a block turned a hit away. */
export function burstBlock(particles, x, y) {
  for (let i = 0; i < 8; i += 1) {
    const angle = -Math.PI / 2 + (particles.random() - 0.5) * 1.8;
    const speed = 140 + particles.random() * 180;
    add(particles.list, {
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.18 + particles.random() * 0.1, age: 0, size: 2 + particles.random() * 2, colour: '#7ec8ff',
    });
  }
}

/** Dust where a foot lands or a fighter slides. */
export function puffDust(particles, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    add(particles.list, {
      kind: 'dust', x: x + (particles.random() - 0.5) * 26, y: y - particles.random() * 6,
      vx: (particles.random() - 0.5) * 90, vy: -20 - particles.random() * 50,
      life: 0.4 + particles.random() * 0.25, age: 0, size: 5 + particles.random() * 7, colour: '#8a7f70',
    });
  }
}

/** A fireball's trailing embers. */
export function trailEmber(particles, x, y, colour) {
  add(particles.list, {
    kind: 'ember', x: x + (particles.random() - 0.5) * 10, y: y + (particles.random() - 0.5) * 10,
    vx: (particles.random() - 0.5) * 40, vy: -30 - particles.random() * 60,
    life: 0.3 + particles.random() * 0.2, age: 0, size: 2 + particles.random() * 3, colour,
  });
}

/** Floating combat text: damage numbers and the round announcements' echoes. */
export function floatText(particles, x, y, text, colour, size) {
  if (particles.texts.length < 12) {
    particles.texts.push({ x, y, text, colour, size: size || 26, life: 0.8, age: 0 });
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') p.vy += 900 * dt;
    else if (p.kind === 'dust') { p.vx *= 0.94; p.vy *= 0.94; }
    else if (p.kind === 'ember') { p.vy -= 140 * dt; p.vx *= 0.98; }
  }
  particles.list = particles.list.filter((p) => p.age < p.life && p.y < FIELD.groundY + 30);
  for (const t of particles.texts) {
    t.age += dt;
    t.y -= 42 * dt;
  }
  particles.texts = particles.texts.filter((t) => t.age < t.life);
}

export function clearParticles(particles) {
  particles.list.length = 0;
  particles.texts.length = 0;
}
