// The screenshot scenes behind ?shot=title|clash|special|ko. Each one plays the real rules
// forward from a fresh match for a fixed, scripted number of steps, so the frame is what a
// short game really looks like and the same seed always gives the same frame.

import { emptyPad } from './input.js';
import { PHASE_FIGHT, PHASE_KO, resetMatch } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_STEPS = 900;

/** Run the world with empty pads until the intro ends and the fight begins. */
function skipIntro(world, stepWorld) {
  const empty = [emptyPad(), emptyPad()];
  for (let i = 0; i < 240 && world.phase !== PHASE_FIGHT; i += 1) stepWorld(world, empty);
}

/** Walk both fighters together, then Kira jabs (Bram blocks) and kicks clean. */
function clashPads(step) {
  const p1 = emptyPad();
  const p2 = emptyPad();
  if (step < 70) {
    p1.right = true;
    p2.left = true;
  } else if (step === 72) {
    p1.jab = true;
    p2.down = true;
  } else if (step > 72 && step < 100) {
    p2.down = true;
  } else if (step === 100) {
    p1.kick = true;
  }
  return [p1, p2];
}

/** Walk Kira partway in, then he throws a fireball while Bram holds his guard. */
function specialPads(step) {
  const p1 = emptyPad();
  const p2 = emptyPad();
  if (step < 15) {
    p1.right = true;
  } else if (step === 20) {
    p1.special = true;
    p2.down = true;
  } else if (step > 20) {
    p2.down = true;
  }
  return [p1, p2];
}

/** Walk together, then Kira's kick finishes a weakened Bram. */
function koPads(step) {
  const p1 = emptyPad();
  const p2 = emptyPad();
  if (step < 55) {
    p1.right = true;
    p2.left = true;
  } else if (step === 58) {
    p1.kick = true;
  }
  return [p1, p2];
}

function runScript(world, stepWorld, padsAt, stopWhen) {
  for (let step = 0; step < MAX_STEPS; step += 1) {
    stepWorld(world, padsAt(step));
    if (stopWhen(world, step)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (title, clash, special or ko; any other name is title)
 * and return the screen to draw over it.
 */
export function stageShot(name, world, stepWorld) {
  resetMatch(world);
  if (name !== 'clash' && name !== 'special' && name !== 'ko') {
    // Title: both fighters posed on the stage, no fight yet.
    world.announce = { main: '', sub: '', age: 999, life: 1 };
    return { screen: SCREEN_TITLE };
  }

  if (name === 'clash') {
    skipIntro(world, stepWorld);
    runScript(world, stepWorld, clashPads, (w) => w.hitstop > 0 && w.fighters[0].state === 'kick');
    return { screen: SCREEN_PLAY };
  }

  if (name === 'special') {
    world.fighters[0].meter = 100;
    world.fighters[1].meter = 100;
    skipIntro(world, stepWorld);
    runScript(world, stepWorld, specialPads, (w) => {
      const p = w.projectiles[0];
      return p !== undefined && w.fighters[1].x - p.x < 110;
    });
    return { screen: SCREEN_PLAY };
  }

  // ko
  world.fighters[1].hp = 6;
  skipIntro(world, stepWorld);
  runScript(world, stepWorld, koPads, (w) => w.phase === PHASE_KO && w.phaseT >= 0.25);
  return { screen: SCREEN_PLAY };
}
