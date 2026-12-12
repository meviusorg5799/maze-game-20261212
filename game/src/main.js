// main.js — Lanternwick game state and rules: five seeded hedge-gardens,
// smooth cell-to-cell walking, a lantern whose oil drains as you explore,
// three sun-seeds to unlock the glowing gate, thorn beds and puddles that
// punish wrong turns, chalk marks and a dash to change your route, a map
// that fills in permanently, and timed + counted runs with star ratings.

import { LEVELS, SEEDS_TO_UNLOCK } from './levels.js';
import { findPath, generateMaze, key } from './maze-gen.js';
import { TITLE_LEVEL_BOXES, TITLE_START, draw, mazeGeometry } from './render.js';
import { VIEW } from './hud.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const s = {
  screen: 'title', // title | playing | paused | levelComplete | victory | failed
  levelIndex: 0,
  level: LEVELS[0],
  maze: null,
  gx: 1, gy: 1, px: 1, py: 1,
  face: { x: 1, y: 0 },
  moving: false,
  target: null,
  heldDir: null,
  pathQueue: [],
  dashing: false,
  time: 0, steps: 0, score: 0,
  oil: 100, chalk: 10,
  chalkMarks: new Set(),
  explored: new Set(),
  exploredCount: 0, corridorCount: 1,
  seedsHeld: 0,
  message: '',
  gateSteps: null,
  muted: false,
  clock: 0, flash: 0,
  lanternRadius: 3.4,
  lastStars: 0,
  totalTime: 0, totalSteps: 0, totalSeeds: 0,
  thornCooldown: 0,
};

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function startLevel(index, keepRun = false) {
  s.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  s.level = LEVELS[s.levelIndex];
  s.maze = generateMaze(s.level);
  s.gx = s.maze.start.x; s.gy = s.maze.start.y;
  s.px = s.gx; s.py = s.gy;
  s.face = { x: 1, y: 0 };
  s.moving = false; s.target = null; s.pathQueue = []; s.dashing = false;
  s.time = 0; s.steps = 0;
  if (!keepRun) { s.score = 0; s.totalTime = 0; s.totalSteps = 0; s.totalSeeds = 0; }
  s.oil = s.level.oil;
  s.chalk = s.level.chalk;
  s.chalkMarks = new Set();
  s.explored = new Set();
  s.seedsHeld = 0;
  s.message = s.level.blurb;
  s.flash = 0;
  s.thornCooldown = 0;
  s.corridorCount = s.maze.grid.flat().filter((c) => c === 0).length;
  revealAround(s.gx, s.gy, s.lanternRadius);
  updateGateSteps();
  s.screen = 'playing';
  announce(`Level ${s.levelIndex + 1}: ${s.level.name}. Find three sun-seeds to unlock the gate.`);
}

function revealAround(cx, cy, radius) {
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= s.maze.cols || y >= s.maze.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= radius + 0.4) s.explored.add(key(x, y));
    }
  }
  let count = 0;
  for (const k of s.explored) {
    const [x, y] = k.split(',').map(Number);
    if (s.maze.grid[y][x] === 0) count++;
  }
  s.exploredCount = count;
}

function updateGateSteps() {
  const path = findPath(s.maze, { x: s.gx, y: s.gy }, s.maze.exit);
  s.gateSteps = path ? path.length : null;
}

function isOpen(x, y) {
  return x >= 0 && y >= 0 && x < s.maze.cols && y < s.maze.rows && s.maze.grid[y][x] === 0;
}

function tryStep(dir, dash = false) {
  if (s.screen !== 'playing' || s.target) return false;
  const nx = s.gx + dir.x, ny = s.gy + dir.y;
  s.face = { x: dir.x, y: dir.y };
  if (!isOpen(nx, ny)) { sfx.bump(); return false; }
  s.target = { x: nx, y: ny };
  s.dashing = dash;
  s.moving = true;
  return true;
}

function onEnterCell() {
  s.steps++;
  s.oil = Math.max(0, s.oil - 0.05);
  revealAround(s.gx, s.gy, s.lanternRadius);
  updateGateSteps();
  const here = key(s.gx, s.gy);

  for (const seed of s.maze.seeds) {
    if (!seed.taken && seed.x === s.gx && seed.y === s.gy) {
      seed.taken = true;
      s.seedsHeld++;
      s.totalSeeds++;
      s.score += 150;
      sfx.seed();
      if (s.seedsHeld >= SEEDS_TO_UNLOCK) {
        s.message = 'The gate wakes! Run for the green glow!';
        sfx.gateOpen();
        announce('All three sun-seeds gathered. The gate is open.');
      } else {
        s.message = `Sun-seed ${s.seedsHeld} of ${SEEDS_TO_UNLOCK}! The gate stirs…`;
        announce(s.message);
      }
    }
  }
  for (const flask of s.maze.flasks) {
    if (!flask.taken && flask.x === s.gx && flask.y === s.gy) {
      flask.taken = true;
      s.oil = Math.min(100, s.oil + 28);
      s.score += 40;
      s.message = 'Oil flask! Lantern topped up +28.';
      sfx.flask();
    }
  }
  if (s.maze.thorns.has(here) && s.thornCooldown <= 0) {
    s.oil = Math.max(0, s.oil - 7);
    s.flash = 1;
    s.thornCooldown = 1.2;
    s.message = 'Thorn bed! −7 oil. Chalk it, route around.';
    sfx.thorn();
  } else if (s.maze.puddles.has(here)) {
    s.message = 'Puddle — slow going here.';
  }

  if (s.gx === s.maze.exit.x && s.gy === s.maze.exit.y) {
    if (s.seedsHeld >= SEEDS_TO_UNLOCK) finishLevel();
    else {
      s.message = `Gate chained — ${SEEDS_TO_UNLOCK - s.seedsHeld} more sun-seed(s) wake it.`;
      sfx.bump();
    }
  }
}

function finishLevel() {
  const parSteps = s.maze.solutionLength * 2.6;
  s.lastStars = 1 + (s.steps <= parSteps ? 1 : 0) + (s.oil >= 35 && s.steps <= s.maze.solutionLength * 2.1 ? 1 : 0);
  s.score += Math.round(s.oil) * 5 + s.lastStars * 100;
  s.totalTime += s.time;
  s.totalSteps += s.steps;
  s.pathQueue = [];
  s.target = null;
  s.moving = false;
  if (s.levelIndex >= LEVELS.length - 1) {
    s.screen = 'victory';
    announce('Victory. All five gardens walked.');
  } else {
    s.screen = 'levelComplete';
    announce(`Level ${s.levelIndex + 1} complete.`);
  }
  sfx.win();
}

function update(dt) {
  s.clock += dt;
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 2.2);
  if (s.thornCooldown > 0) s.thornCooldown -= dt;
  if (s.screen !== 'playing') return;

  s.time += dt;
  s.oil = Math.max(0, s.oil - dt * 0.32);
  s.lanternRadius = s.oil < 18 ? 2.2 : 3.4;
  if (s.oil <= 0) {
    s.screen = 'failed';
    s.pathQueue = [];
    s.target = null;
    s.moving = false;
    sfx.lose();
    announce('The lantern went out.');
    return;
  }

  if (!s.target) {
    if (s.pathQueue.length) {
      const next = s.pathQueue[0];
      if (tryStep({ x: next.x - s.gx, y: next.y - s.gy })) s.pathQueue.shift();
      else s.pathQueue = [];
    } else if (s.heldDir) {
      tryStep(s.heldDir);
    }
  }

  if (s.target) {
    const inPuddle = s.maze.puddles.has(key(s.gx, s.gy));
    const speed = (s.dashing ? 13 : inPuddle ? 3.4 : 6.6) * dt;
    const dx = s.target.x - s.px, dy = s.target.y - s.py;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed) {
      s.px = s.target.x; s.py = s.target.y;
      s.gx = s.target.x; s.gy = s.target.y;
      s.target = null;
      s.moving = false;
      sfx.step();
      onEnterCell();
      // A dash carries one extra cell when the way is clear.
      if (s.dashing && s.screen === 'playing') {
        s.dashing = false;
        tryStep(s.face, false);
      }
    } else {
      s.px += (dx / dist) * speed;
      s.py += (dy / dist) * speed;
    }
  }
}

function confirm() {
  if (s.screen === 'title') startLevel(s.levelIndex);
  else if (s.screen === 'paused') s.screen = 'playing';
  else if (s.screen === 'levelComplete') startLevel(s.levelIndex + 1, true);
  else if (s.screen === 'victory') startLevel(0);
  else if (s.screen === 'failed') startLevel(s.levelIndex, true);
}

function doChalk() {
  if (s.screen !== 'playing') return;
  const here = key(s.gx, s.gy);
  if (s.chalkMarks.has(here)) { s.message = 'Already chalked here.'; return; }
  if (s.chalk <= 0) { s.message = 'Out of chalk!'; sfx.bump(); return; }
  s.chalk--;
  s.chalkMarks.add(here);
  s.message = `Chalk mark dropped (${s.chalk} left).`;
  sfx.chalk();
}

function doDash() {
  if (s.screen !== 'playing' || s.target) return;
  if (s.oil < 4) { s.message = 'Too little oil to dash.'; return; }
  if (tryStep(s.face, true)) {
    s.oil = Math.max(0, s.oil - 2);
    s.pathQueue = [];
    s.message = 'Dash! −2 oil.';
    sfx.dash();
  }
}

function click(x, y) {
  if (s.screen === 'title') {
    const picked = TITLE_LEVEL_BOXES.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (picked >= 0) { s.levelIndex = picked; startLevel(picked); s.screen = 'title'; return; }
    if (x >= TITLE_START.x && x <= TITLE_START.x + TITLE_START.w && y >= TITLE_START.y && y <= TITLE_START.y + TITLE_START.h) {
      startLevel(s.levelIndex);
    }
    return;
  }
  if (s.screen !== 'playing') { confirm(); return; }
  const { cell, ox, oy } = mazeGeometry(s);
  const cx = Math.floor((x - ox) / cell), cy = Math.floor((y - oy) / cell);
  if (!isOpen(cx, cy)) return;
  const path = findPath(s.maze, { x: s.gx, y: s.gy }, { x: cx, y: cy });
  if (path && path.length) {
    s.pathQueue = path;
    s.message = `Walking ${path.length} steps — keys take control.`;
  }
}

attachInput(canvas, {
  unlockAudio: () => sfx.unlock(),
  setHeldDir: (dir) => { s.heldDir = dir; if (dir) s.pathQueue = []; },
  confirm,
  chalk: doChalk,
  dash: doDash,
  pause: () => {
    if (s.screen === 'playing') s.screen = 'paused';
    else if (s.screen === 'paused') s.screen = 'playing';
  },
  restart: () => { if (s.screen !== 'title') startLevel(s.levelIndex, true); },
  mute: () => { setMuted(!isMuted()); s.muted = isMuted(); },
  pickLevel: (i) => { if (s.screen === 'title') { startLevel(i); s.screen = 'title'; } },
  button: (id) => {
    if (id === 'chalk') doChalk();
    else if (id === 'dash') doDash();
    else if (id === 'pause') { if (s.screen === 'playing') s.screen = 'paused'; else if (s.screen === 'paused') s.screen = 'playing'; }
    else if (id === 'restart') { if (s.screen !== 'title') startLevel(s.levelIndex, true); }
    else if (id === 'mute') { setMuted(!isMuted()); s.muted = isMuted(); }
    else if (id === 'title') { startLevel(s.levelIndex); s.screen = 'title'; }
  },
  click,
});

// ---- deterministic demo staging for screenshots (?demo=cover|title|hard|victory)
// Stages a real mid-run state through the game's own rules data: a walked
// route to the sun-seeds, explored map, chalk marks, timer and step count.
function stageDemo(name) {
  if (name === 'title') { startLevel(0); s.screen = 'title'; return; }
  const levelIndex = name === 'hard' || name === 'victory' ? 4 : 2;
  startLevel(levelIndex);
  // Cover shows the payoff moment: all three sun-seeds lit, gate open,
  // bearer mid-run for the EXIT. Hard shows the hunt one seed short.
  const seedsToTake = name === 'hard' ? 2 : 3;
  let route = [];
  let from = { ...s.maze.start };
  for (let i = 0; i < seedsToTake; i++) {
    const leg = findPath(s.maze, from, s.maze.seeds[i]) || [];
    route = route.concat(leg);
    from = { ...s.maze.seeds[i] };
    s.maze.seeds[i].taken = true;
  }
  s.seedsHeld = seedsToTake;
  s.totalSeeds = seedsToTake;
  const toGate = findPath(s.maze, from, s.maze.exit) || [];
  const walked = route.concat(toGate.slice(0, Math.floor(toGate.length * (name === 'cover' ? 0.5 : 0.62))));
  for (const c of walked) revealAround(c.x, c.y, name === 'cover' ? 3.5 : 3.2);
  walked.forEach((c, i) => { if (i > 0 && i % 13 === 0) s.chalkMarks.add(key(c.x, c.y)); });
  s.chalk = s.level.chalk - s.chalkMarks.size;
  const pos = walked[walked.length - 1] || s.maze.start;
  const before = walked[walked.length - 2] || pos;
  s.gx = pos.x; s.gy = pos.y; s.px = pos.x; s.py = pos.y;
  s.face = { x: Math.sign(pos.x - before.x) || 1, y: Math.sign(pos.y - before.y) };
  revealAround(s.gx, s.gy, s.lanternRadius);
  revealAround(s.maze.exit.x, s.maze.exit.y, 1.6);
  for (const seed of s.maze.seeds) if (!seed.taken) revealAround(seed.x, seed.y, 1.6);
  s.steps = walked.length + (name === 'cover' ? 41 : 88);
  s.time = name === 'cover' ? 107 : 214;
  s.oil = name === 'cover' ? 63 : 41;
  s.score = seedsToTake * 150 + 80;
  s.message = name === 'hard'
    ? 'One sun-seed left in the deep rows…'
    : 'Gate open! Run for the EXIT glow!';
  updateGateSteps();
  if (name === 'victory') {
    s.totalTime = 612; s.totalSteps = 1047; s.totalSeeds = 15;
    s.score = 4850; s.lastStars = 3; s.time = 214; s.steps = 268;
    s.screen = 'victory';
  }
}

const params = new URLSearchParams(location.search);
const demo = params.get('demo');
if (demo) stageDemo(demo);
else { startLevel(0); s.screen = 'title'; }

// Small handle for automated play-testing in a headless browser.
window.__lanternwick = { state: s, startLevel, confirm, chalk: doChalk, dash: doDash };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
