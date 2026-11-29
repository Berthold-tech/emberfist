// Keyboard input for two players on one keyboard, plus the menu keys.
// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2: arrows move/jump/block, J jab, K kick, L special.
// Enter/Space/click confirms (start, rematch); P pauses; M toggles sound.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const PLAYER_KEYS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', jab: 'KeyJ', kick: 'KeyK', special: 'KeyL' },
];

const GAME_CODES = new Set([
  ...PLAYER_KEYS.flatMap((m) => Object.values(m)),
  'Enter', 'Space', 'KeyP', 'KeyM', 'KeyR',
]);

/** A snapshot of what each player is holding this frame, with fresh presses marked. */
export function emptyPad() {
  return { left: false, right: false, jump: false, down: false, jab: false, kick: false, special: false };
}

export function createInput(target) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    if (!GAME_CODES.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown() {
    actions |= ACTION_CONFIRM;
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('pointerdown', onPointerDown);

  function padFor(playerIndex) {
    const map = PLAYER_KEYS[playerIndex];
    const pad = emptyPad();
    pad.left = held.has(map.left);
    pad.right = held.has(map.right);
    pad.jump = held.has(map.jump);
    pad.down = held.has(map.down);
    pad.jab = pressed.has(map.jab);
    pad.kick = pressed.has(map.kick);
    pad.special = pressed.has(map.special);
    return pad;
  }

  return {
    /** Both players' pads for this frame; call once per step, then the presses clear. */
    takePads() {
      const pads = [padFor(0), padFor(1)];
      pressed.clear();
      return pads;
    },
    /** Menu actions pressed since the last call (confirm / pause / mute). */
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
  };
}
