// hud.js — Lanternwick's frame: the always-visible top bar (level, timer,
// step counter, sun-seeds, lantern oil, chalk, score) and the side panel
// whose map fills in permanently as you walk, plus the gate compass, the
// legend, and the clickable on-screen buttons (shared with input.js).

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

function label(ctx, text, x, y, size = 13, color = '#9fd8c9', align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawTopHud(ctx, s) {
  ctx.fillStyle = '#0a262e';
  ctx.fillRect(0, 0, VIEW.w, 62);
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(0, 62, VIEW.w, 3);

  label(ctx, '🏮 LANTERNWICK', 22, 32, 20, '#ffd98a', 'left', '800');
  label(ctx, `LEVEL ${s.levelIndex + 1}/5 · ${s.level.name}`, 252, 32, 15, '#e8fff6', 'left', '700');

  // Timed + counted run, always on screen.
  label(ctx, '⏱ TIME', 620, 18, 11, '#9fd8c9');
  label(ctx, fmtTime(s.time), 620, 42, 22, '#ffffff', 'left', '800');
  label(ctx, '👣 STEPS', 716, 18, 11, '#9fd8c9');
  label(ctx, String(s.steps), 716, 42, 22, '#ffffff', 'left', '800');
  label(ctx, '★ SCORE', 806, 18, 11, '#9fd8c9');
  label(ctx, String(s.score), 806, 42, 22, '#ffd98a', 'left', '800');

  // Sun-seeds: three sockets that light up; the gate needs all three.
  label(ctx, '☀ SUN-SEEDS', 902, 18, 11, '#9fd8c9');
  for (let i = 0; i < SEEDS_TO_UNLOCK; i++) {
    const cx = 920 + i * 34, cy = 42;
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    if (i < s.seedsHeld) {
      ctx.fillStyle = '#ffcf4d'; ctx.fill();
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, '☀', cx, cy + 1, 14, '#7a4b00', 'center', '800');
    } else {
      ctx.fillStyle = '#123a42'; ctx.fill();
      ctx.strokeStyle = '#3f7d74'; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, '·', cx, cy, 16, '#3f7d74', 'center', '800');
    }
  }

  // Lantern oil meter.
  label(ctx, '🛢 OIL', 1046, 18, 11, s.oil < 25 ? '#ff9d7a' : '#9fd8c9');
  roundRect(ctx, 1046, 30, 150, 18, 9);
  ctx.fillStyle = '#123a42'; ctx.fill();
  const frac = Math.max(0, Math.min(1, s.oil / 100));
  if (frac > 0) {
    roundRect(ctx, 1048, 32, 146 * frac, 14, 7);
    ctx.fillStyle = s.oil < 25 ? '#ff7a4d' : '#ffb84d';
    ctx.fill();
  }
  label(ctx, `${Math.ceil(s.oil)}%`, 1210, 40, 15, '#ffffff', 'left', '800');
}

export function drawPanel(ctx, s) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = '#0a262e'; ctx.fill();
  ctx.strokeStyle = '#1e4d55'; ctx.lineWidth = 2; ctx.stroke();

  label(ctx, '◆ MAP — FILLS AS YOU WALK', PANEL.x + 16, PANEL.y + 20, 14, '#ffd98a', 'left', '800');
  const pct = Math.round((s.exploredCount / s.corridorCount) * 100);
  label(ctx, `explored ${pct}%`, PANEL.x + PANEL.w - 16, PANEL.y + 20, 12.5, '#7fb5a6', 'right', '700');
  drawMinimap(ctx, s);

  const oy = PANEL.y + 222;
  const gateOpen = s.seedsHeld >= SEEDS_TO_UNLOCK;
  label(ctx, gateOpen ? '🔓 GATE OPEN — RUN FOR THE GLOW!' : `🔒 GATE LOCKED — ${SEEDS_TO_UNLOCK - s.seedsHeld} SUN-SEED${SEEDS_TO_UNLOCK - s.seedsHeld === 1 ? '' : 'S'} TO FIND`,
    PANEL.x + 16, oy, 14.5, gateOpen ? '#a7f36b' : '#ffd98a', 'left', '800');
  label(ctx, s.message || s.level.blurb, PANEL.x + 16, oy + 23, 13, '#cfeee4');

  drawCompass(ctx, s, PANEL.x + 44, oy + 66);
  label(ctx, 'GATE COMPASS', PANEL.x + 84, oy + 50, 11, '#9fd8c9');
  label(ctx, s.gateSteps == null ? '— steps' : `≈ ${s.gateSteps} steps`, PANEL.x + 84, oy + 71, 17, '#ffffff', 'left', '800');
  label(ctx, `✕ chalk left: ${s.chalk}`, PANEL.x + 84, oy + 94, 14, '#cfeee4');

  // Legend, so every screenshot explains itself.
  const ly = oy + 120;
  const items = [
    ['#ffcf4d', '☀ sun-seed'], ['#7ee787', '★ glowing gate'],
    ['#e5484d', '✿ thorn bed −oil'], ['#4da3ff', '💧 puddle slows'],
    ['#ffb84d', '🛢 oil flask +oil'], ['#ffffff', '✕ your chalk mark'],
  ];
  items.forEach(([color, text], i) => {
    const x = PANEL.x + 16 + (i % 2) * 164;
    const y = ly + Math.floor(i / 2) * 20;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 6, y, 6, 0, Math.PI * 2); ctx.fill();
    label(ctx, text, x + 18, y, 13, '#cfeee4');
  });

  for (const b of BUTTONS) {
    const active = (b.id === 'mute' && s.muted) || (b.id === 'pause' && s.screen === 'paused');
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = active ? '#7a4b00' : '#14424d'; ctx.fill();
    ctx.strokeStyle = '#2e6b66'; ctx.lineWidth = 1.5; ctx.stroke();
    label(ctx, b.id === 'mute' && s.muted ? '✕ Muted' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w > 60 ? 14.5 : 18, '#e8fff6', 'center', '700');
  }
  label(ctx, 'Arrows/WASD move · click a corridor to walk', PANEL.x + PANEL.w / 2, 660, 12.5, '#7fb5a6', 'center');
  label(ctx, 'C chalk · Shift dash · P pause · R restart · M mute', PANEL.x + PANEL.w / 2, 680, 12.5, '#7fb5a6', 'center');
}

function drawMinimap(ctx, s) {
  const box = { x: PANEL.x + 16, y: PANEL.y + 36, w: PANEL.w - 32, h: 168 };
  roundRect(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, 10);
  ctx.fillStyle = '#06181d'; ctx.fill();
  ctx.strokeStyle = '#1e4d55'; ctx.lineWidth = 1.5; ctx.stroke();

  const { cols, rows } = s.maze;
  const cell = Math.min(box.w / cols, box.h / rows);
  const ox = box.x + (box.w - cell * cols) / 2;
  const oy = box.y + (box.h - cell * rows) / 2;

  // Only explored corridors appear: the map literally fills as you go.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!s.explored.has(key(x, y))) continue;
      ctx.fillStyle = s.maze.grid[y][x] === 1 ? '#1d5c4d' : '#c9a86a';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const k of s.chalkMarks) {
    const [x, y] = k.split(',').map(Number);
    label(ctx, '✕', ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, Math.max(9, cell), '#ffffff', 'center', '800');
  }
  for (const seed of s.maze.seeds) {
    if (seed.taken || !s.explored.has(key(seed.x, seed.y))) continue;
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(ox + (seed.x + 0.5) * cell, oy + (seed.y + 0.5) * cell, Math.max(3, cell * 0.32), 0, Math.PI * 2); ctx.fill();
  }
  const e = s.maze.exit;
  if (s.explored.has(key(e.x, e.y)) || s.seedsHeld >= SEEDS_TO_UNLOCK) {
    ctx.fillStyle = '#7ee787';
    ctx.beginPath(); ctx.arc(ox + (e.x + 0.5) * cell, oy + (e.y + 0.5) * cell, Math.max(4, cell * 0.42), 0, Math.PI * 2); ctx.fill();
    label(ctx, '★', ox + (e.x + 0.5) * cell, oy + (e.y + 0.5) * cell + 1, Math.max(9, cell * 0.9), '#0a3d1e', 'center', '800');
  }
  // Player dot with a white ring.
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(ox + (s.px + 0.5) * cell, oy + (s.py + 0.5) * cell, Math.max(3.5, cell * 0.36), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
}

function drawCompass(ctx, s, cx, cy) {
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#06181d'; ctx.fill();
  ctx.strokeStyle = '#2e6b66'; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, 'N', cx, cy - 19, 10, '#7fb5a6', 'center', '800');
  const angle = Math.atan2(s.maze.exit.y - s.py, s.maze.exit.x - s.px);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = s.seedsHeld >= SEEDS_TO_UNLOCK ? '#7ee787' : '#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(19, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
