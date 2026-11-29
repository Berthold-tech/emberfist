// The match: two fighters, rounds, a timer, hitstop, projectiles and the KO sequence.
// One fixed step advances everything; the renderer only reads this state, it never changes it.

import { FIELD, METER, ROUNDS_TO_WIN, ROUND_SECONDS, STEP } from './config.js';
import { applyHit, attackBox, createFighter, hurtbox, resetFighter, STATE_BLOCK, STATE_BLOCKSTUN, STATE_CROUCH, STATE_HIT, STATE_IDLE, STATE_KO, STATE_WALK, STATE_WIN, stepFighter } from './fighter.js';
import { burstBlock, burstHit, clearParticles, createParticles, floatText, puffDust, stepParticles, trailEmber } from './particles.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_KO = 'ko';
export const PHASE_OVER = 'over';

const START_X = [430, 850];
const INTRO_SECONDS = 1.7;
const KO_SECONDS = 2.8;

export function createWorld(random, defs) {
  const world = {
    random,
    defs,
    fighters: [createFighter(0, defs[0], START_X[0], 1), createFighter(1, defs[1], START_X[1], -1)],
    phase: PHASE_INTRO,
    phaseT: 0,
    round: 1,
    timer: ROUND_SECONDS,
    hitstop: 0,
    shake: 0,
    lastHit: null,
    projectiles: [],
    particles: createParticles(random),
    announce: { main: 'ROUND 1', sub: 'First to 2 rounds', age: 0, life: INTRO_SECONDS },
    winner: -1,
    roundWinner: -1,
    soundQueue: [],
    stepCount: 0,
  };
  return world;
}

export function resetMatch(world) {
  world.fighters[0].wins = 0;
  world.fighters[1].wins = 0;
  world.round = 1;
  world.winner = -1;
  world.roundWinner = -1;
  startRound(world);
}

export function startRound(world) {
  resetFighter(world.fighters[0], START_X[0], 1);
  resetFighter(world.fighters[1], START_X[1], -1);
  world.projectiles.length = 0;
  clearParticles(world.particles);
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  world.timer = ROUND_SECONDS;
  world.hitstop = 0;
  world.shake = 0;
  world.roundWinner = -1;
  world.announce = { main: `ROUND ${world.round}`, sub: 'First to 2 rounds', age: 0, life: INTRO_SECONDS };
}

function queueSound(world, name) {
  world.soundQueue.push(name);
}

/** Keep the fighters facing each other while they stand free on the ground. */
function faceEachOther(world) {
  const [a, b] = world.fighters;
  if (a.x < b.x) { a.facing = 1; b.facing = -1; }
  else { a.facing = -1; b.facing = 1; }
}

function freeToTurn(f) {
  return (f.state === STATE_IDLE || f.state === STATE_WALK || f.state === STATE_CROUCH || f.state === STATE_BLOCK) && f.onGround;
}

/** Push the fighters apart when their bodies overlap; they never pass through each other. */
function separateBodies(world) {
  const [a, b] = world.fighters;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(FIELD.leftWall + a.def.width / 2, Math.min(FIELD.rightWall - a.def.width / 2, a.x));
    b.x = Math.max(FIELD.leftWall + b.def.width / 2, Math.min(FIELD.rightWall - b.def.width / 2, b.x));
  }
}

function contactPoint(box, hurt) {
  return {
    x: box.x0 < hurt.x0 ? hurt.x0 : box.x0,
    y: (Math.max(box.y0, hurt.y0) + Math.min(box.y1, hurt.y1)) / 2,
  };
}

/** Resolve one attack's active frames against the other fighter. */
function resolveAttack(world, attacker, foe) {
  const box = attackBox(attacker);
  if (!box || attacker.attackHasHit) return;
  const hurt = hurtbox(foe);
  const overlap = box.x0 < hurt.x1 && box.x1 > hurt.x0 && box.y0 < hurt.y1 && box.y1 > hurt.y0;
  if (!overlap) return;
  attacker.attackHasHit = true;
  const def = box.def;
  const blocked = foe.state === STATE_BLOCK && foe.onGround && foe.facing === -attacker.facing;
  const point = contactPoint(box, hurt);
  world.lastHit = { x: point.x, y: point.y, blocked };
  if (blocked) {
    applyHit(foe, def, true);
    burstBlock(world.particles, point.x, point.y);
    world.hitstop = Math.max(world.hitstop, 2);
    world.shake = Math.max(world.shake, 3);
    foe.meter = Math.min(METER.max, foe.meter + METER.onBlock);
    attacker.meter = Math.min(METER.max, attacker.meter + METER.onBlock);
    queueSound(world, 'block');
  } else {
    const ko = applyHit(foe, def, false);
    burstHit(world.particles, point.x, point.y, '#ffe066', def.damage >= 9 ? 16 : 10);
    floatText(world.particles, point.x, point.y - 30, String(def.damage), '#ffe066', 26);
    world.hitstop = Math.max(world.hitstop, def.hitstop);
    world.shake = Math.max(world.shake, 4 + def.damage);
    foe.meter = Math.min(METER.max, foe.meter + METER.onHitTaken);
    attacker.meter = Math.min(METER.max, attacker.meter + METER.onHitDealt);
    queueSound(world, 'hit');
    if (ko) enterKo(world, attacker.index);
  }
}

function spawnProjectile(world, owner) {
  const f = world.fighters[owner];
  const def = f.def.special;
  const colour = owner === 0 ? '#ff7a2a' : '#7ec8ff';
  world.projectiles.push({
    x: f.x + f.facing * (f.def.width / 2 + def.projectileSize),
    y: f.y - f.def.height * 0.62,
    vx: f.facing * def.projectileSpeed,
    owner,
    def,
    size: def.projectileSize,
    colour,
    life: 0,
  });
  queueSound(world, 'special');
}

function stepProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.life += dt;
    trailEmber(world.particles, p.x, p.y, p.colour);
    const foe = world.fighters[1 - p.owner];
    if (foe.state !== STATE_KO) {
      const hurt = hurtbox(foe);
      const hit = p.x + p.size / 2 > hurt.x0 && p.x - p.size / 2 < hurt.x1 && p.y > hurt.y0 && p.y < hurt.y1;
      if (hit) {
        const blocked = foe.state === STATE_BLOCK && foe.onGround && foe.facing === -Math.sign(p.vx);
        if (blocked) {
          applyHit(foe, p.def, true);
          world.lastHit = { x: p.x, y: p.y, blocked: true };
          burstBlock(world.particles, p.x, p.y);
          world.hitstop = Math.max(world.hitstop, 2);
          queueSound(world, 'block');
        } else {
          const ko = applyHit(foe, p.def, false);
          world.lastHit = { x: p.x, y: p.y, blocked: false };
          burstHit(world.particles, p.x, p.y, p.colour, 14);
          floatText(world.particles, p.x, p.y - 30, String(p.def.damage), p.colour, 26);
          world.hitstop = Math.max(world.hitstop, p.def.hitstop);
          world.shake = Math.max(world.shake, 8);
          queueSound(world, 'hit');
          if (ko) enterKo(world, p.owner);
        }
        p.life = 99;
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life < 2.5 && p.x > FIELD.leftWall - 40 && p.x < FIELD.rightWall + 40);
}

function enterKo(world, winnerIndex) {
  world.phase = PHASE_KO;
  world.phaseT = 0;
  world.roundWinner = winnerIndex;
  world.fighters[winnerIndex].state = STATE_WIN;
  world.fighters[winnerIndex].stateT = 0;
  world.announce = { main: 'K.O.!', sub: `${world.defs[winnerIndex].name} takes the round`, age: 0, life: KO_SECONDS };
  world.shake = 14;
  queueSound(world, 'ko');
}

function endRoundByTimeout(world) {
  const [a, b] = world.fighters;
  if (a.hp === b.hp) {
    world.announce = { main: 'DRAW', sub: 'The round is fought again', age: 0, life: 1.6 };
    world.phase = PHASE_KO;
    world.phaseT = 0;
    world.roundWinner = -1;
    return;
  }
  const winnerIndex = a.hp > b.hp ? 0 : 1;
  world.fighters[winnerIndex].state = STATE_WIN;
  world.fighters[winnerIndex].stateT = 0;
  enterKo(world, winnerIndex);
  world.announce = { main: 'TIME UP', sub: `${world.defs[winnerIndex].name} takes the round`, age: 0, life: KO_SECONDS };
}

/** Advance the whole match one fixed step. `pads` is [pad0, pad1] from input or a script. */
export function stepWorld(world, pads) {
  world.stepCount += 1;
  world.announce.age += STEP;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.9);

  if (world.hitstop > 0) {
    world.hitstop -= 1;
    stepParticles(world.particles, STEP);
    return;
  }

  if (world.phase === PHASE_INTRO) {
    world.phaseT += STEP;
    if (world.phaseT >= INTRO_SECONDS) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      world.announce = { main: 'FIGHT!', sub: '', age: 0, life: 0.8 };
      queueSound(world, 'bell');
    }
    stepParticles(world.particles, STEP);
    return;
  }

  if (world.phase === PHASE_KO) {
    world.phaseT += STEP;
    // Slow-motion beat: the loser stays down, the winner holds the pose.
    stepParticles(world.particles, STEP * 0.4);
    if (world.phaseT >= KO_SECONDS) {
      if (world.roundWinner >= 0) {
        world.fighters[world.roundWinner].wins += 1;
        if (world.fighters[world.roundWinner].wins >= ROUNDS_TO_WIN) {
          world.phase = PHASE_OVER;
          world.phaseT = 0;
          world.winner = world.roundWinner;
          world.announce = {
            main: `${world.defs[world.winner].name} WINS`,
            sub: 'Champion of the Sunken Colosseum',
            age: 0,
            life: 999,
          };
          queueSound(world, 'win');
          return;
        }
      }
      world.round += 1;
      startRound(world);
    }
    return;
  }

  if (world.phase === PHASE_OVER) {
    stepParticles(world.particles, STEP);
    return;
  }

  // PHASE_FIGHT
  world.timer -= STEP;
  if (world.timer <= 0) {
    world.timer = 0;
    endRoundByTimeout(world);
    return;
  }
  const [a, b] = world.fighters;
  if (freeToTurn(a) && freeToTurn(b)) faceEachOther(world);
  const eventA = stepFighter(a, pads[0], STEP);
  const eventB = stepFighter(b, pads[1], STEP);
  if (eventA === 'special') spawnProjectile(world, 0);
  if (eventB === 'special') spawnProjectile(world, 1);
  if (eventA === 'land') puffDust(world.particles, a.x, FIELD.groundY, 5);
  if (eventB === 'land') puffDust(world.particles, b.x, FIELD.groundY, 5);
  separateBodies(world);
  resolveAttack(world, a, b);
  resolveAttack(world, b, a);
  stepProjectiles(world, STEP);
  stepParticles(world.particles, STEP);
}

/** Drain the sound cues queued this step (main.js plays them). */
export function takeSounds(world) {
  const out = world.soundQueue;
  world.soundQueue = [];
  return out;
}
