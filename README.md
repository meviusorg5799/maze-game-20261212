# Lanternwick — The Sunken Hedge

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/meviusorg5799/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/meviusorg5799/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A poster-bright lantern maze game: deep indigo night, a coral hedge, cream
gravel paths and a cyan lantern-bearer. Gather **3 sun-seeds** to wake the
glowing EXIT gate — beacon beam, big EXIT pill and all — then escape through
it before your lantern oil runs out. The map fills in permanently as you
walk: explored corridors turn cream-and-coral over the violet silhouette of
the unexplored maze, in the garden and on the side-panel map alike.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step.

- **Arrows / WASD** — walk the hedge (hold to keep going)
- **Mouse click** on a corridor — pathfind and walk there; on-screen D-pad works too
- **C** — drop a chalk mark (limited) to remember dead ends
- **Shift** — dash two cells, costs a little oil
- **P** pause · **R** restart · **M** mute · **1–5** pick a garden on the title screen

## Features

- 5 seeded procedural mazes (17×11 up to 33×19), braided with more loops,
  thorn beds and puddles as the gardens deepen
- A complete run in every screenshot: big readable maze, objective banner
  ("GATE OPEN — RUN TO THE EXIT"), chained-or-glowing EXIT gate with a
  beacon beam, a map that fills as you go, and a big-type HUD with timer,
  steps, score, sun-seeds and oil always up
- Explored-vs-unexplored contrast you can read at thumbnail size: cream
  paths and coral hedge where you have walked, violet silhouette where not
- Lantern oil that drains as you explore; oil flasks refill it, thorn beds
  (−7 oil) and puddles (slow going) punish wrong turns
- Sun-seed hunt spread across each garden, EXIT compass with step estimate,
  chalk marks, dash, score and 1–3 star ratings per garden
- Title screen with sunburst art, instructions and level select, pause,
  level-complete and final victory screens with total time / steps / score
- Generated WebAudio sound (no audio files), smooth animated movement,
  original art and names throughout

## Layout

- `game/index.html` — the page; `game/src/` splits the game by job:
  `main.js` (state and rules), `maze-gen.js` (seeded mazes and pathfinding),
  `render.js` (poster-palette maze, gate beacon, screens), `hud.js`
  (big-type top bar, filling map, buttons), `input.js` (keyboard and mouse),
  `audio.js` (generated sound), `levels.js` (the five gardens)
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game

## License

MIT — see [LICENSE](LICENSE).
