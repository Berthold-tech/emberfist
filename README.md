[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Berthold-tech/emberfist/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Berthold-tech/emberfist/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Emberfist — Duel of the Twin Flames

A complete, original two-player fighting game for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two fighters, one screen, best of three rounds: Kira the Ember Blade (fast, katana) against Bram the Stone Bulwark (heavy, war hammer) in the Sunken Colosseum at dusk.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no build step.

| | Player 1 — Kira | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | J |
| Kick | G | K |
| Special (50 meter) | H — fireball | L — shockwave |

Enter starts a match and rematches; P pauses; M mutes; R rematches. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

## What is inside

- **Moves with distinct reach and recovery:** a quick jab, a longer kick, and a meter-cost special projectile — each with its own startup, active and recovery frames.
- **Feel:** hitstop that freezes the action on every landed hit, hit sparks, block glints, screen shake, dust, KO slow-motion, and synthesised WebAudio sound (no audio files).
- **Look:** two fighters with distinct silhouettes and colours, a dusk colosseum stage with torches, banners and a crowd, drawn entirely in code.
- **Structure:** the game's own source is split by job — `config.js` (tuning), `fighter.js` (state machine), `world.js` (match, rounds, timer), `render.js` (stage, fighters, HUD), `particles.js` (sparks and dust), `sound.js` (synth effects), `input.js` (two-player keyboard), `shots.js` (deterministic screenshot scenes), `main.js` (boot and loop).

## Screenshots

Four real renders of the game's own code, staged deterministically with `?shot=` and seed 7 (see `shots.json`): the title screen, a mid-fight clash, Kira's fireball against Bram's guard, and the K.O. that ends a round.
