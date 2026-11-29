// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and match over.
//
// ?seed=N fixes the random stream. ?shot=title|clash|special|ko (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { FIGHTERS, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createWorld, PHASE_OVER, resetMatch, stepWorld, takeSounds } from './world.js';
import { createSound, playSound, toggleMute } from './sound.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), FIGHTERS);
const renderer = createRenderer(canvas);
const sound = createSound();

function announce(message) {
  status.textContent = message;
}

function playQueuedSounds() {
  for (const name of takeSounds(world)) playSound(sound, name);
}

function runShot(name) {
  const scene = stageShot(name, world, stepWorld);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(window);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startMatch() {
    resetMatch(world);
    screen = SCREEN_PLAY;
    announce('Fighting. Player 1: A D move, W jump, S block, F jab, G kick, H fireball. Player 2: arrows, J K L.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMute(sound);
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const pads = input.takePads();
        stepWorld(world, pads);
        accumulator -= STEP;
        if (world.phase === PHASE_OVER) {
          screen = SCREEN_OVER;
          announce(`${FIGHTERS[world.winner].name} wins the match. Press Enter for a rematch.`);
          break;
        }
      }
      playQueuedSounds();
    } else {
      accumulator = 0;
    }
    if (screen !== SCREEN_TITLE) renderer.draw(world, screen);
    else renderer.draw(world, SCREEN_TITLE);
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfist. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
