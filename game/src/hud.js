// hud.js — Lanternwick's frame in the poster palette: a big-type top bar
// (level, timer, step counter, sun-seeds, lantern oil, score) and the side
// panel whose map fills in permanently as you walk — explored corridors in
// cream and coral over a faint violet silhouette of the whole maze — plus
// the gate compass, the legend, and the clickable on-screen buttons
// (shared with input.js).

import { key } from './maze-gen.js';
import { SEEDS_TO_UNLOCK } from './levels.js';

export const VIEW = { w: 1280, h: 720 };
export const MAZE_AREA = { x: 20, y: 76, w: 884, h: 620 };
export const PANEL = { x: 924, y: 76, w: 336, h: 620 };

// Clickable buttons in the side panel; input.js hit-tests these same rects.
export const BUTTONS = [
  { id: 'chalk', label: '✕ Chalk', x: 940, y: 468, w: 92, h: 34 },
  { id: 'dash', label: '» Dash', x: 1040, y: 468, w: 92, h: 34 },
  { id: 'pause', label: '❚❚ Pause', x: 1140, y: 468, w: 104, h: 34 },
  { id: 'restart', label: '↺ Restart', x: 940, y: 508, w: 92, h: 34 },
  { id: 'mute', label: '♪ Sound', x: 1040, y: 508, w: 92, h: 34 },
  { id: 'title', label: '⌂ Title', x: 1140, y: 508, w: 104, h: 34 },
  { id: 'up', label: '▲', x: 1072, y: 552, w: 56, h: 42 },
  { id: 'left', label: '◀', x: 1008, y: 600, w: 56, h: 42 },
  { id: 'down', label: '▼', x: 1072, y: 600, w: 56, h: 42 },
  { id: 'right', label: '▶', x: 1136, y: 600, w: 56, h: 42 },
];

export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function label(ctx, text, x, y, size = 13, color = '#a5b4fc', align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawTopHud(ctx, s) {
  ctx.fillStyle = '#1e0f45';
  ctx.fillRect(0, 0, VIEW.w, 62);
  ctx.fillStyle = '#ff6b4a';
  ctx.fillRect(0, 62, VIEW.w, 4);

  label(ctx, '🏮 LANTERNWICK', 20, 32, 23, '#ffe3a1', 'left', '800');
  label(ctx, `LEVEL ${s.levelIndex + 1}/5 · ${s.level.name}`, 244, 32, 16.5, '#ffffff', 'left', '700');

  // Timed + counted run, always on screen, big enough for a thumbnail.
  label(ctx, '⏱ TIME', 612, 17, 12, '#a5b4fc', 'left', '700');
  label(ctx, fmtTime(s.time), 612, 43, 27, '#ffffff', 'left', '800');
  label(ctx, '👣 STEPS', 708, 17, 12, '#a5b4fc', 'left', '700');
  label(ctx, String(s.steps), 708, 43, 27, '#ffffff', 'left', '800');
  label(ctx, '★ SCORE', 798, 17, 12, '#a5b4fc', 'left', '700');
  label(ctx, String(s.score), 798, 43, 27, '#ffd166', 'left', '800');

  // Sun-seeds: three big sockets that light up; the gate needs all three.
  label(ctx, '★ SUN-SEEDS', 888, 17, 12, '#a5b4fc', 'left', '700');
  for (let i = 0; i < SEEDS_TO_UNLOCK; i++) {
    const cx = 906 + i * 38, cy = 43;
    ctx.beginPath(); ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
    if (i < s.seedsHeld) {
      ctx.fillStyle = '#fbbf24'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      label(ctx, '★', cx, cy + 1, 16, '#7c2d12', 'center', '800');
    } else {
      ctx.fillStyle = '#2b1b63'; ctx.fill();
      ctx.strokeStyle = '#7c6cf0'; ctx.lineWidth = 2.5; ctx.stroke();
      label(ctx, '·', cx, cy, 18, '#7c6cf0', 'center', '800');
    }
  }

  // Lantern oil meter, thick and labelled with its percentage.
  label(ctx, '🛢 OIL', 1036, 17, 12, s.oil < 25 ? '#ff9d7a' : '#a5b4fc', 'left', '700');
  roundRect(ctx, 1036, 29, 142, 21, 10);
  ctx.fillStyle = '#2b1b63'; ctx.fill();
  ctx.strokeStyle = '#7c6cf0'; ctx.lineWidth = 1.5; ctx.stroke();
  const frac = Math.max(0, Math.min(1, s.oil / 100));
  if (frac > 0) {
    roundRect(ctx, 1038, 31, 138 * frac, 17, 8);
    ctx.fillStyle = s.oil < 25 ? '#ff2e88' : '#ffb84d';
    ctx.fill();
  }
  label(ctx, `${Math.ceil(s.oil)}%`, 1186, 41, 17, '#ffffff', 'left', '800');
}

export function drawPanel(ctx, s) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = '#1e0f45'; ctx.fill();
  ctx.strokeStyle = '#5546b8'; ctx.lineWidth = 2.5; ctx.stroke();

  label(ctx, '◆ MAP — FILLS AS YOU WALK', PANEL.x + 16, PANEL.y + 21, 15.5, '#ffe3a1', 'left', '800');
  const pct = Math.round((s.exploredCount / s.corridorCount) * 100);
  label(ctx, `${pct}%`, PANEL.x + PANEL.w - 16, PANEL.y + 21, 17, '#22d3ee', 'right', '800');
  drawMinimap(ctx, s);

  const oy = PANEL.y + 226;
  const gateOpen = s.seedsHeld >= SEEDS_TO_UNLOCK;
  const left = SEEDS_TO_UNLOCK - s.seedsHeld;
  label(ctx, gateOpen ? '★ GATE OPEN — RUN TO EXIT!' : `🔒 GATE LOCKED · ${left} SEED${left === 1 ? '' : 'S'} TO GO`,
    PANEL.x + 16, oy, 16.5, gateOpen ? '#4ade80' : '#ffd166', 'left', '800');
  label(ctx, s.message || s.level.blurb, PANEL.x + 16, oy + 25, 14.5, '#e0e7ff');

  drawCompass(ctx, s, PANEL.x + 46, oy + 68);
  label(ctx, 'EXIT COMPASS', PANEL.x + 88, oy + 50, 12, '#a5b4fc', 'left', '700');
  label(ctx, s.gateSteps == null ? '— steps' : `≈ ${s.gateSteps} steps to EXIT`, PANEL.x + 88, oy + 73, 19, '#ffffff', 'left', '800');
  label(ctx, `✕ chalk left: ${s.chalk}`, PANEL.x + 88, oy + 97, 15, '#e0e7ff');

  // Legend, so every screenshot explains itself.
  const ly = oy + 114;
  const items = [
    ['#fbbf24', '★ sun-seed'], ['#4ade80', '★ EXIT gate'],
    ['#ff2e88', '✿ thorn bed −oil'], ['#22d3ee', '💧 puddle slows'],
    ['#ffb84d', '🛢 oil flask +oil'], ['#ffffff', '✕ your chalk mark'],
  ];
  items.forEach(([color, text], i) => {
    const x = PANEL.x + 16 + (i % 2) * 164;
    const y = ly + Math.floor(i / 2) * 20;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 7, y, 7, 0, Math.PI * 2); ctx.fill();
    label(ctx, text, x + 20, y, 14.5, '#e0e7ff');
  });

  for (const b of BUTTONS) {
    const active = (b.id === 'mute' && s.muted) || (b.id === 'pause' && s.screen === 'paused');
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = active ? '#d63c2a' : '#2b1b63'; ctx.fill();
    ctx.strokeStyle = '#7c6cf0'; ctx.lineWidth = 1.8; ctx.stroke();
    label(ctx, b.id === 'mute' && s.muted ? '✕ Muted' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w > 60 ? 15 : 19, '#ffffff', 'center', '700');
  }
  label(ctx, 'Arrows/WASD move · click a corridor to walk', PANEL.x + PANEL.w / 2, 662, 13, '#a5b4fc', 'center');
  label(ctx, 'C chalk · Shift dash · P pause · R restart · M mute', PANEL.x + PANEL.w / 2, 682, 13, '#a5b4fc', 'center');
}

function drawMinimap(ctx, s) {
  const box = { x: PANEL.x + 16, y: PANEL.y + 38, w: PANEL.w - 32, h: 168 };
  roundRect(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, 10);
  ctx.fillStyle = '#150a33'; ctx.fill();
  ctx.strokeStyle = '#5546b8'; ctx.lineWidth = 1.8; ctx.stroke();

  const { cols, rows } = s.maze;
  const cell = Math.min(box.w / cols, box.h / rows);
  const ox = box.x + (box.w - cell * cols) / 2;
  const oy = box.y + (box.h - cell * rows) / 2;

  // The whole maze is a faint violet silhouette; everywhere you have walked
  // fills in cream-and-coral, so the explored share reads at a glance.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const seen = s.explored.has(key(x, y));
      const wall = s.maze.grid[y][x] === 1;
      ctx.fillStyle = seen ? (wall ? '#d63c2a' : '#ffe3a1') : (wall ? '#241052' : '#3d348b');
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const k of s.chalkMarks) {
    const [x, y] = k.split(',').map(Number);
    label(ctx, '✕', ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, Math.max(10, cell), '#150a33', 'center', '800');
  }
  for (const seed of s.maze.seeds) {
    if (seed.taken || !s.explored.has(key(seed.x, seed.y))) continue;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(ox + (seed.x + 0.5) * cell, oy + (seed.y + 0.5) * cell, Math.max(4, cell * 0.38), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  const e = s.maze.exit;
  if (s.explored.has(key(e.x, e.y)) || s.seedsHeld >= SEEDS_TO_UNLOCK) {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(ox + (e.x + 0.5) * cell, oy + (e.y + 0.5) * cell, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, '★', ox + (e.x + 0.5) * cell, oy + (e.y + 0.5) * cell + 1, Math.max(11, cell * 1.0), '#052e16', 'center', '800');
  }
  // Player dot: cyan with a white ring, matching the bearer in the maze.
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath(); ctx.arc(ox + (s.px + 0.5) * cell, oy + (s.py + 0.5) * cell, Math.max(5, cell * 0.45), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke();
}

function drawCompass(ctx, s, cx, cy) {
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#150a33'; ctx.fill();
  ctx.strokeStyle = '#7c6cf0'; ctx.lineWidth = 2.2; ctx.stroke();
  label(ctx, 'N', cx, cy - 21, 11, '#a5b4fc', 'center', '800');
  const angle = Math.atan2(s.maze.exit.y - s.py, s.maze.exit.x - s.px);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = s.seedsHeld >= SEEDS_TO_UNLOCK ? '#4ade80' : '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(21, 0); ctx.lineTo(-10, -9); ctx.lineTo(-4, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
