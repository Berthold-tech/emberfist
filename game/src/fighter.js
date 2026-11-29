// One fighter: a state machine over a fixed-step simulation.
// States: intro, idle, walk, jump, crouch, block, jab, kick, special, hit, blockstun, ko, win.
// Attacks run on frame data from config.js: startup, active, recovery; a hit lands only in
// the active frames, once per attack, and only inside the attack's range.

import { FIELD, GRAVITY } from './config.js';

export const STATE_INTRO = 'intro';
export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_CROUCH = 'crouch';
export const STATE_BLOCK = 'block';
export const STATE_JAB = 'jab';
export const STATE_KICK = 'kick';
export const STATE_SPECIAL = 'special';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

const ATTACK_STATES = { jab: STATE_JAB, kick: STATE_KICK, special: STATE_SPECIAL };

export function createFighter(index, def, x, facing) {
  return {
    index,
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    state: STATE_IDLE,
    stateT: 0,
    stunFrames: 0,
    attackId: 0,
    attackHasHit: false,
    specialSpawned: false,
    onGround: true,
    wins: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = FIELD.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = 100;
  f.meter = 0;
  f.state = STATE_IDLE;
  f.stateT = 0;
  f.stunFrames = 0;
  f.attackHasHit = false;
  f.specialSpawned = false;
  f.onGround = true;
}

/** The fighter's body box, for collision and for being hit. */
export function hurtbox(f) {
  const crouched = f.state === STATE_CROUCH || f.state === STATE_BLOCK;
  const height = crouched ? f.def.height * 0.72 : f.def.height;
  return { x0: f.x - f.def.width / 2, x1: f.x + f.def.width / 2, y0: f.y - height, y1: f.y };
}

/** The active attack's reach box, or null when no attack is in its active frames. */
export function attackBox(f) {
  const move = attackMove(f);
  if (!move) return null;
  const def = f.def[move];
  const t = f.stateT;
  if (t < def.startup || t >= def.startup + def.active) return null;
  const reach = f.x + f.facing * def.range;
  const x0 = Math.min(f.x + f.facing * (f.def.width / 2), reach);
  const x1 = Math.max(f.x + f.facing * (f.def.width / 2), reach);
  return { x0, x1, y0: f.y - f.def.height * 0.82, y1: f.y - f.def.height * 0.28, move, def };
}

export function attackMove(f) {
  if (f.state === STATE_JAB) return 'jab';
  if (f.state === STATE_KICK) return 'kick';
  if (f.state === STATE_SPECIAL) return 'special';
  return null;
}

function startAttack(f, move) {
  f.state = ATTACK_STATES[move];
  f.stateT = 0;
  f.attackId += 1;
  f.attackHasHit = false;
  f.specialSpawned = false;
  f.vx = 0;
}

function attackTotal(def) {
  return def.startup + def.active + def.recovery;
}

function canAct(f) {
  return f.state === STATE_IDLE || f.state === STATE_WALK || f.state === STATE_CROUCH || f.state === STATE_BLOCK;
}

/**
 * Advance one fighter one fixed step. `pad` is this fighter's input snapshot.
 * Returns 'special' on the step a special's projectile must spawn, 'land' on landing, else null.
 */
export function stepFighter(f, pad, dt) {
  f.stateT += 1;
  let event = null;

  if (f.state === STATE_KO || f.state === STATE_WIN || f.state === STATE_INTRO) {
    f.vx = 0;
    if (f.state === STATE_JUMP) { /* unreachable */ }
  } else if (f.state === STATE_HIT || f.state === STATE_BLOCKSTUN) {
    // Stun length was stored in stunFrames by applyHit; count down, then recover.
    if (f.stateT >= f.stunFrames) {
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
    f.vx *= 0.86;
  } else if (attackMove(f)) {
    const move = attackMove(f);
    const def = f.def[move];
    if (move === 'special' && !f.specialSpawned && f.stateT >= def.startup) {
      f.specialSpawned = true;
      event = 'special';
    }
    if (f.stateT >= attackTotal(def)) {
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
    f.vx = 0;
  } else {
    // Grounded, actionable states.
    if (pad.down && f.onGround) {
      f.state = STATE_BLOCK;
      f.vx = 0;
    } else if (pad.jump && f.onGround) {
      f.state = STATE_JUMP;
      f.vy = f.def.jumpVelocity;
      f.onGround = false;
    } else if (pad.jab && f.onGround) {
      startAttack(f, 'jab');
    } else if (pad.kick && f.onGround) {
      startAttack(f, 'kick');
    } else if (pad.special && f.onGround && f.meter >= 50) {
      f.meter -= 50;
      startAttack(f, 'special');
    } else if (f.onGround) {
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      if (dir !== 0) {
        f.state = STATE_WALK;
        f.vx = dir * f.def.speed;
      } else {
        f.state = STATE_IDLE;
        f.vx = 0;
      }
    }
  }

  // Air physics and ground. An airborne fighter that is not stunned or attacking reads as jumping.
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    if (f.state === STATE_IDLE || f.state === STATE_WALK || f.state === STATE_CROUCH || f.state === STATE_BLOCK) f.state = STATE_JUMP;
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= FIELD.groundY) {
    if (!f.onGround && f.vy > 0) event = 'land';
    f.y = FIELD.groundY;
    f.vy = 0;
    f.onGround = true;
    if (f.state === STATE_JUMP) {
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
  }
  const half = f.def.width / 2;
  if (f.x < FIELD.leftWall + half) f.x = FIELD.leftWall + half;
  if (f.x > FIELD.rightWall - half) f.x = FIELD.rightWall - half;
  return event;
}

/** Apply a landed hit: damage, stun, pushback. Returns true when it KOs. */
export function applyHit(f, def, blocked) {
  if (blocked) {
    f.hp = Math.max(0, f.hp - 1);
    f.state = STATE_BLOCKSTUN;
    f.stateT = 0;
    f.stunFrames = def.blockstun;
    f.vx = f.facing * -def.push * 0.4;
  } else {
    f.hp = Math.max(0, f.hp - def.damage);
    f.state = STATE_HIT;
    f.stateT = 0;
    f.stunFrames = def.hitstun;
    f.vx = f.facing * -def.push;
  }
  if (f.hp <= 0) {
    f.state = STATE_KO;
    f.stateT = 0;
    f.vx = 0;
    return true;
  }
  return false;
}
