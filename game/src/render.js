// render.js — drawing Lanternwick: the hedge maze at dusk, the lantern glow
// that reveals it, sun-seeds and the glowing gate, thorn beds and puddles,
// chalk marks, the little lantern-bearer, and every screen (title, pause,
// level-complete, victory, lantern-out). Explored ground stays lit in warm
// colour; unexplored hedge is a dark silhouette you can still read.

import { key } from './maze-gen.js';
import { LEVELS, SEEDS_TO_UNLOCK } from './levels.js';
import { MAZE_AREA, VIEW, drawPanel, drawTopHud, fmtTime, roundRect } from './hud.js';

export const TITLE_START = { x: 440, y: 546, w: 400, h: 54 };
export const TITLE_LEVEL_BOXES = LEVELS.map((_, i) => ({ x: 330 + i * 128, y: 466, w: 112, h: 64 }));

export function mazeGeometry(s) {
  const cell = Math.min(MAZE_AREA.w / s.maze.cols, MAZE_AREA.h / s.maze.rows);
  return {
    cell,
    ox: MAZE_AREA.x + (MAZE_AREA.w - cell * s.maze.cols) / 2,
    oy: MAZE_AREA.y + (MAZE_AREA.h - cell * s.maze.rows) / 2,
  };
}

const hash = (x, y, n) => {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
};

function text(ctx, str, x, y, size, color, align = 'center', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function draw(ctx, s) {
  ctx.fillStyle = '#06181d';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawMaze(ctx, s);
  drawTopHud(ctx, s);
  drawPanel(ctx, s);
  if (s.screen === 'title') drawTitle(ctx, s);
  else if (s.screen === 'paused') drawOverlay(ctx, '❚❚ PAUSED', ['The lantern waits. Press P or tap Pause to walk on.'], 'Resume');
  else if (s.screen === 'levelComplete') drawLevelComplete(ctx, s);
  else if (s.screen === 'victory') drawVictory(ctx, s);
  else if (s.screen === 'failed') drawOverlay(ctx, '🕯 THE LANTERN WENT OUT',
    [`Level ${s.levelIndex + 1} · ${fmtTime(s.time)} · ${s.steps} steps · ${s.seedsHeld}/${SEEDS_TO_UNLOCK} sun-seeds`,
     'Grab oil flasks, dodge thorn beds, and chalk your turns.'], 'Try again (Enter)');
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(229,72,77,${0.22 * s.flash})`;
    ctx.fillRect(MAZE_AREA.x, MAZE_AREA.y, MAZE_AREA.w, MAZE_AREA.h);
  }
}

function drawMaze(ctx, s) {
  const { cell, ox, oy } = mazeGeometry(s);
  const { cols, rows, grid } = s.maze;

  // Garden frame.
  roundRect(ctx, ox - 8, oy - 8, cell * cols + 16, cell * rows + 16, 14);
  ctx.fillStyle = '#0a262e'; ctx.fill();
  ctx.strokeStyle = '#1e4d55'; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * cell, py = oy + y * cell;
      const seen = s.explored.has(key(x, y));
      const dist = Math.hypot(x - s.px, y - s.py);
      const lit = Math.max(0, 1 - dist / (s.lanternRadius + 1.5));
      if (grid[y][x] === 1) {
        // Hedge wall: deep green when explored, dark silhouette before that
        // (still clearly a wall against the blue-grey unexplored path).
        ctx.fillStyle = seen ? '#1d6b4a' : '#123f36';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        if (seen) {
          ctx.fillStyle = '#2a8a5f';
          ctx.fillRect(px, py, cell + 0.5, cell * 0.34);
          ctx.fillStyle = 'rgba(167,243,107,0.55)';
          for (let n = 0; n < 3; n++) {
            ctx.beginPath();
            ctx.arc(px + cell * (0.2 + 0.6 * hash(x, y, n)), py + cell * (0.2 + 0.6 * hash(y, x, n + 7)), Math.max(1.4, cell * 0.055), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Corridor: warm gravel path once explored, cold blue-grey before.
        ctx.fillStyle = seen ? '#d9b878' : '#274b57';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        if (seen) {
          ctx.fillStyle = 'rgba(122,84,32,0.35)';
          for (let n = 0; n < 2; n++) {
            ctx.beginPath();
            ctx.arc(px + cell * (0.25 + 0.5 * hash(x, y, n + 20)), py + cell * (0.25 + 0.5 * hash(y, x, n + 30)), Math.max(1.2, cell * 0.045), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (lit > 0) {
        ctx.fillStyle = `rgba(255,184,77,${0.20 * lit})`;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
  }

  const centre = (c) => ({ x: ox + (c.x + 0.5) * cell, y: oy + (c.y + 0.5) * cell });

  // Puddles and thorn beds (only once explored — surprises stay surprises).
  for (const k of s.maze.puddles) {
    const [x, y] = k.split(',').map(Number);
    if (!s.explored.has(k)) continue;
    const c = centre({ x, y });
    ctx.fillStyle = '#3d8bfd';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, cell * 0.38, cell * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(c.x - cell * 0.12, c.y - cell * 0.07, cell * 0.13, cell * 0.06, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const k of s.maze.thorns) {
    const [x, y] = k.split(',').map(Number);
    if (!s.explored.has(k)) continue;
    const c = centre({ x, y });
    ctx.strokeStyle = '#5c2e1e'; ctx.lineWidth = Math.max(2, cell * 0.07);
    for (let n = 0; n < 4; n++) {
      const a = hash(x, y, n + 40) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(c.x - Math.cos(a) * cell * 0.34, c.y - Math.sin(a) * cell * 0.34);
      ctx.lineTo(c.x + Math.cos(a) * cell * 0.34, c.y + Math.sin(a) * cell * 0.34);
      ctx.stroke();
    }
    ctx.fillStyle = '#e5484d';
    for (let n = 0; n < 3; n++) {
      ctx.beginPath();
      ctx.arc(c.x + (hash(x, y, n + 50) - 0.5) * cell * 0.55, c.y + (hash(y, x, n + 60) - 0.5) * cell * 0.55, Math.max(2.4, cell * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Chalk marks the player dropped.
  for (const k of s.chalkMarks) {
    const [x, y] = k.split(',').map(Number);
    const c = centre({ x, y });
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2.5, cell * 0.1); ctx.lineCap = 'round';
    const r = cell * 0.26;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }

  // Oil flasks.
  for (const f of s.maze.flasks) {
    if (f.taken || !s.explored.has(key(f.x, f.y))) continue;
    const c = centre(f);
    ctx.fillStyle = '#8a5a12';
    roundRect(ctx, c.x - cell * 0.16, c.y - cell * 0.05, cell * 0.32, cell * 0.36, cell * 0.1); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    roundRect(ctx, c.x - cell * 0.11, c.y + cell * 0.02, cell * 0.22, cell * 0.24, cell * 0.07); ctx.fill();
    ctx.fillStyle = '#5c3d08';
    ctx.fillRect(c.x - cell * 0.07, c.y - cell * 0.22, cell * 0.14, cell * 0.18);
  }

  // Sun-seeds: little suns with rays, pulsing so they read at thumbnail size.
  for (const seed of s.maze.seeds) {
    if (seed.taken || !s.explored.has(key(seed.x, seed.y))) continue;
    const c = centre(seed);
    const pulse = 1 + 0.12 * Math.sin(s.clock * 4 + seed.x);
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = Math.max(2, cell * 0.08); ctx.lineCap = 'round';
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2 + s.clock * 0.6;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * cell * 0.24 * pulse, c.y + Math.sin(a) * cell * 0.24 * pulse);
      ctx.lineTo(c.x + Math.cos(a) * cell * 0.4 * pulse, c.y + Math.sin(a) * cell * 0.4 * pulse);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(c.x, c.y, cell * 0.21 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(c.x, c.y, cell * 0.11 * pulse, 0, Math.PI * 2); ctx.fill();
  }

  drawGate(ctx, s, centre(s.maze.exit), cell);
  drawPlayer(ctx, s, ox, oy, cell);

  // Lantern glow over everything nearby.
  const pc = { x: ox + (s.px + 0.5) * cell, y: oy + (s.py + 0.5) * cell };
  const glow = ctx.createRadialGradient(pc.x, pc.y, cell * 0.4, pc.x, pc.y, cell * (s.lanternRadius + 1.2));
  glow.addColorStop(0, 'rgba(255,205,110,0.34)');
  glow.addColorStop(0.55, 'rgba(255,170,70,0.13)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ox, oy, cell * cols, cell * rows);
}

function drawGate(ctx, s, c, cell) {
  const open = s.seedsHeld >= SEEDS_TO_UNLOCK;
  const w = cell * 0.95, h = cell * 1.18;
  // Halo so the way out is worth finding — and findable.
  const halo = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, cell * 1.7);
  halo.addColorStop(0, open ? 'rgba(126,231,135,0.75)' : 'rgba(255,207,77,0.55)');
  halo.addColorStop(1, 'rgba(126,231,135,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(c.x, c.y, cell * 1.7, 0, Math.PI * 2); ctx.fill();

  // Stone arch with a glowing door.
  ctx.fillStyle = '#3d5a52';
  roundRect(ctx, c.x - w / 2, c.y - h / 2, w, h, w * 0.42); ctx.fill();
  ctx.fillStyle = open ? '#a7f36b' : '#ffdf8a';
  roundRect(ctx, c.x - w * 0.34, c.y - h * 0.38, w * 0.68, h * 0.82, w * 0.3); ctx.fill();
  ctx.fillStyle = open ? '#eaffd0' : '#fff6d8';
  roundRect(ctx, c.x - w * 0.2, c.y - h * 0.28, w * 0.4, h * 0.66, w * 0.2); ctx.fill();
  text(ctx, '★', c.x, c.y - h * 0.52, Math.max(14, cell * 0.62), open ? '#a7f36b' : '#ffcf4d', 'center', '800');
  if (!open) {
    // Chains + padlock: locked until three sun-seeds wake it.
    ctx.strokeStyle = '#263238'; ctx.lineWidth = Math.max(3, cell * 0.11);
    ctx.beginPath();
    ctx.moveTo(c.x - w * 0.42, c.y - h * 0.22); ctx.lineTo(c.x + w * 0.42, c.y + h * 0.18);
    ctx.moveTo(c.x + w * 0.42, c.y - h * 0.22); ctx.lineTo(c.x - w * 0.42, c.y + h * 0.18);
    ctx.stroke();
    ctx.fillStyle = '#37474f';
    roundRect(ctx, c.x - cell * 0.2, c.y - cell * 0.05, cell * 0.4, cell * 0.36, cell * 0.08); ctx.fill();
    text(ctx, '🔒', c.x, c.y + cell * 0.14, Math.max(13, cell * 0.5), '#ffffff');
  } else {
    text(ctx, 'EXIT', c.x, c.y + h * 0.62, Math.max(12, cell * 0.44), '#a7f36b', 'center', '800');
  }
}

function drawPlayer(ctx, s, ox, oy, cell) {
  const cx = ox + (s.px + 0.5) * cell;
  const cy = oy + (s.py + 0.5) * cell + Math.sin(s.clock * 6) * (s.moving ? cell * 0.03 : cell * 0.015);
  const r = cell * 0.34;
  // Cloak.
  ctx.fillStyle = '#14635d';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.25);
  ctx.quadraticCurveTo(cx + r * 1.15, cy + r * 0.2, cx + r * 0.85, cy + r * 1.15);
  ctx.quadraticCurveTo(cx, cy + r * 0.8, cx - r * 0.85, cy + r * 1.15);
  ctx.quadraticCurveTo(cx - r * 1.15, cy + r * 0.2, cx, cy - r * 1.25);
  ctx.fill();
  ctx.strokeStyle = '#0a3d39'; ctx.lineWidth = 2; ctx.stroke();
  // Hood + face.
  ctx.fillStyle = '#1b7f74';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.55, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath(); ctx.arc(cx + s.face.x * r * 0.16, cy - r * 0.45 + s.face.y * r * 0.1, r * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.arc(cx + s.face.x * r * 0.22 - r * 0.14, cy - r * 0.48, Math.max(1.4, r * 0.07), 0, Math.PI * 2);
  ctx.arc(cx + s.face.x * r * 0.22 + r * 0.14, cy - r * 0.48, Math.max(1.4, r * 0.07), 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, swung toward the facing direction.
  const lx = cx + (s.face.x * 0.9 + 0.55) * r, ly = cy + r * 0.35 + s.face.y * r * 0.4;
  ctx.strokeStyle = '#5c3d08'; ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy + r * 0.1); ctx.lineTo(lx, ly - r * 0.42); ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  roundRect(ctx, lx - r * 0.3, ly - r * 0.42, r * 0.6, r * 0.78, r * 0.16); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4b00'; ctx.lineWidth = Math.max(1.6, r * 0.09);
  roundRect(ctx, lx - r * 0.3, ly - r * 0.42, r * 0.6, r * 0.78, r * 0.16); ctx.stroke();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4,22,27,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = '#0a262e'; ctx.fill();
  ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 3; ctx.stroke();
}

function drawTitle(ctx, s) {
  panel(ctx, 250, 84, 780, 552);
  text(ctx, '🏮 LANTERNWICK', 640, 142, 54, '#ffd98a', 'center', '800');
  text(ctx, '— THE SUNKEN HEDGE —', 640, 188, 22, '#7ee787', 'center', '800');
  text(ctx, 'Carry your lantern through five hedge-gardens at dusk.', 640, 228, 19, '#e8fff6');
  text(ctx, 'Gather 3 sun-seeds ☀ to wake the glowing gate, then escape', 640, 258, 19, '#e8fff6');
  text(ctx, 'before your oil runs out. The map fills in as you walk.', 640, 288, 19, '#e8fff6');

  const rows = [
    ['Arrows / WASD', 'walk the hedge (hold to keep going)'],
    ['Click a corridor', 'pathfind and walk there · D-pad too'],
    ['C = chalk · Shift = dash', 'mark dead ends · dash costs oil'],
    ['Thorns −oil · puddles slow', 'wrong turns cost — watch the meter'],
    ['Timed + counted run', 'fewer steps, faster feet, more stars'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 330, 326 + i * 24, 16, '#ffd98a', 'left', '800');
    text(ctx, b, 604, 326 + i * 24, 16, '#cfeee4', 'left', '600');
  });

  text(ctx, 'CHOOSE A GARDEN (keys 1–5)', 640, 450, 14, '#9fd8c9', 'center', '800');
  TITLE_LEVEL_BOXES.forEach((b, i) => {
    const selected = i === s.levelIndex;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = selected ? '#7a4b00' : '#14424d'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffcf4d' : '#2e6b66'; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
    text(ctx, String(i + 1), b.x + b.w / 2, b.y + 24, 26, '#ffffff', 'center', '800');
    text(ctx, `${LEVELS[i].cols}×${LEVELS[i].rows}`, b.x + b.w / 2, b.y + 52, 14, '#cfeee4');
  });

  roundRect(ctx, TITLE_START.x, TITLE_START.y, TITLE_START.w, TITLE_START.h, 14);
  ctx.fillStyle = '#ffb84d'; ctx.fill();
  text(ctx, `▶  ENTER ${LEVELS[s.levelIndex].name.toUpperCase()}`, 640, TITLE_START.y + 28, 20, '#4a2c00', 'center', '800');
}

function drawOverlay(ctx, title, lines, button) {
  panel(ctx, 340, 210, 600, 300);
  text(ctx, title, 640, 282, 38, '#ffd98a', 'center', '800');
  lines.forEach((line, i) => text(ctx, line, 640, 340 + i * 34, 18, '#e8fff6'));
  roundRect(ctx, 490, 428, 300, 52, 12);
  ctx.fillStyle = '#ffb84d'; ctx.fill();
  text(ctx, button, 640, 455, 19, '#4a2c00', 'center', '800');
}

function statRow(ctx, labelText, value, y) {
  text(ctx, labelText, 500, y, 19, '#9fd8c9', 'left', '700');
  text(ctx, value, 780, y, 21, '#ffffff', 'right', '800');
}

function stars(ctx, count, cx, y, size = 44) {
  for (let i = 0; i < 3; i++) {
    text(ctx, i < count ? '★' : '☆', cx + (i - 1) * (size + 14), y, size, i < count ? '#ffcf4d' : '#3f7d74', 'center', '800');
  }
}

function drawLevelComplete(ctx, s) {
  panel(ctx, 340, 150, 600, 420);
  text(ctx, '⛩ THROUGH THE GATE!', 640, 212, 38, '#a7f36b', 'center', '800');
  text(ctx, `Level ${s.levelIndex + 1} · ${s.level.name}`, 640, 252, 19, '#cfeee4');
  stars(ctx, s.lastStars, 640, 306);
  statRow(ctx, '⏱ Time', fmtTime(s.time), 362);
  statRow(ctx, '👣 Steps', String(s.steps), 398);
  statRow(ctx, '🛢 Oil left', `${Math.ceil(s.oil)}%`, 434);
  statRow(ctx, '★ Score', String(s.score), 470);
  roundRect(ctx, 460, 500, 360, 54, 12);
  ctx.fillStyle = '#ffb84d'; ctx.fill();
  text(ctx, `▶ NEXT GARDEN: ${LEVELS[s.levelIndex + 1].name.toUpperCase()}`, 640, 528, 17, '#4a2c00', 'center', '800');
}

function drawVictory(ctx, s) {
  panel(ctx, 300, 110, 680, 500);
  text(ctx, '🏆 THE GATE BELOW IS OPEN', 640, 176, 40, '#ffd98a', 'center', '800');
  text(ctx, 'All five gardens walked. The lantern still burns.', 640, 220, 19, '#e8fff6');
  stars(ctx, s.lastStars, 640, 282, 54);
  statRow(ctx, '⏱ Total time', fmtTime(s.totalTime), 346);
  statRow(ctx, '👣 Total steps', String(s.totalSteps), 386);
  statRow(ctx, '☀ Sun-seeds gathered', String(s.totalSeeds), 426);
  statRow(ctx, '★ Final score', String(s.score), 466);
  roundRect(ctx, 470, 512, 340, 56, 12);
  ctx.fillStyle = '#ffb84d'; ctx.fill();
  text(ctx, '↺ PLAY AGAIN (Enter)', 640, 541, 20, '#4a2c00', 'center', '800');
}
