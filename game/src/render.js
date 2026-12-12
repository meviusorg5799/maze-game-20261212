// render.js — drawing Lanternwick as a poster: deep indigo night, a coral
// hedge, cream gravel paths, a cyan lantern-bearer and a gate with a beacon
// beam and a big EXIT pill, so every screenshot reads at thumbnail size.
// Explored ground stays bright; unexplored maze is a violet silhouette you
// can still read. Also draws every screen (title, pause, level-complete,
// victory, lantern-out) in the same bold palette.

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
  ctx.fillStyle = '#150a33';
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
    ctx.fillStyle = `rgba(255,46,136,${0.22 * s.flash})`;
    ctx.fillRect(MAZE_AREA.x, MAZE_AREA.y, MAZE_AREA.w, MAZE_AREA.h);
  }
}

function drawMaze(ctx, s) {
  const { cell, ox, oy } = mazeGeometry(s);
  const { cols, rows, grid } = s.maze;

  // Garden frame: indigo card, coral keyline.
  roundRect(ctx, ox - 8, oy - 8, cell * cols + 16, cell * rows + 16, 14);
  ctx.fillStyle = '#241052'; ctx.fill();
  ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 3; ctx.stroke();

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * cell, py = oy + y * cell;
      const seen = s.explored.has(key(x, y));
      const dist = Math.hypot(x - s.px, y - s.py);
      const lit = Math.max(0, 1 - dist / (s.lanternRadius + 1.5));
      if (grid[y][x] === 1) {
        // Coral hedge once explored; deep violet silhouette before that,
        // still clearly a wall against the lighter violet unexplored path.
        ctx.fillStyle = seen ? '#d63c2a' : '#2b1b63';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        if (seen) {
          ctx.fillStyle = '#ff7a4d';
          ctx.fillRect(px, py, cell + 0.5, cell * 0.36);
          ctx.fillStyle = 'rgba(255,209,102,0.8)';
          for (let n = 0; n < 3; n++) {
            ctx.beginPath();
            ctx.arc(px + cell * (0.2 + 0.6 * hash(x, y, n)), py + cell * (0.2 + 0.6 * hash(y, x, n + 7)), Math.max(1.6, cell * 0.06), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Cream gravel path once explored, violet before — the explored
        // route pops hard against the unexplored half of the maze.
        ctx.fillStyle = seen ? '#ffe3a1' : '#5546b8';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        if (seen) {
          ctx.fillStyle = 'rgba(180,83,9,0.35)';
          for (let n = 0; n < 2; n++) {
            ctx.beginPath();
            ctx.arc(px + cell * (0.25 + 0.5 * hash(x, y, n + 20)), py + cell * (0.25 + 0.5 * hash(y, x, n + 30)), Math.max(1.4, cell * 0.05), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (lit > 0) {
        ctx.fillStyle = `rgba(255,190,80,${0.18 * lit})`;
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
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, cell * 0.42, cell * 0.29, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(c.x - cell * 0.13, c.y - cell * 0.08, cell * 0.15, cell * 0.07, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const k of s.maze.thorns) {
    const [x, y] = k.split(',').map(Number);
    if (!s.explored.has(k)) continue;
    const c = centre({ x, y });
    ctx.strokeStyle = '#3b0a2a'; ctx.lineWidth = Math.max(2.5, cell * 0.09);
    for (let n = 0; n < 4; n++) {
      const a = hash(x, y, n + 40) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(c.x - Math.cos(a) * cell * 0.38, c.y - Math.sin(a) * cell * 0.38);
      ctx.lineTo(c.x + Math.cos(a) * cell * 0.38, c.y + Math.sin(a) * cell * 0.38);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff2e88';
    for (let n = 0; n < 3; n++) {
      ctx.beginPath();
      ctx.arc(c.x + (hash(x, y, n + 50) - 0.5) * cell * 0.55, c.y + (hash(y, x, n + 60) - 0.5) * cell * 0.55, Math.max(3, cell * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Chalk marks the player dropped: white X with a dark keyline.
  for (const k of s.chalkMarks) {
    const [x, y] = k.split(',').map(Number);
    const c = centre({ x, y });
    const r = cell * 0.3;
    for (const [color, w] of [['#150a33', Math.max(5, cell * 0.17)], ['#ffffff', Math.max(3, cell * 0.11)]]) {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
      ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
      ctx.stroke();
    }
  }

  // Oil flasks.
  for (const f of s.maze.flasks) {
    if (f.taken || !s.explored.has(key(f.x, f.y))) continue;
    const c = centre(f);
    ctx.fillStyle = '#7c2d12';
    roundRect(ctx, c.x - cell * 0.2, c.y - cell * 0.06, cell * 0.4, cell * 0.44, cell * 0.12); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    roundRect(ctx, c.x - cell * 0.14, c.y + cell * 0.03, cell * 0.28, cell * 0.3, cell * 0.08); ctx.fill();
    ctx.fillStyle = '#431407';
    ctx.fillRect(c.x - cell * 0.09, c.y - cell * 0.27, cell * 0.18, cell * 0.22);
  }

  // Sun-seeds: big little suns with rays, pulsing so they read at thumbnail size.
  for (const seed of s.maze.seeds) {
    if (seed.taken || !s.explored.has(key(seed.x, seed.y))) continue;
    const c = centre(seed);
    const pulse = 1 + 0.12 * Math.sin(s.clock * 4 + seed.x);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = Math.max(3, cell * 0.1); ctx.lineCap = 'round';
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2 + s.clock * 0.6;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * cell * 0.3 * pulse, c.y + Math.sin(a) * cell * 0.3 * pulse);
      ctx.lineTo(c.x + Math.cos(a) * cell * 0.48 * pulse, c.y + Math.sin(a) * cell * 0.48 * pulse);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(c.x, c.y, cell * 0.26 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath(); ctx.arc(c.x, c.y, cell * 0.13 * pulse, 0, Math.PI * 2); ctx.fill();
  }

  // Lantern glow over the maze (gate and bearer draw after it, staying crisp).
  const pc = { x: ox + (s.px + 0.5) * cell, y: oy + (s.py + 0.5) * cell };
  const glow = ctx.createRadialGradient(pc.x, pc.y, cell * 0.4, pc.x, pc.y, cell * (s.lanternRadius + 1.2));
  glow.addColorStop(0, 'rgba(255,205,110,0.34)');
  glow.addColorStop(0.55, 'rgba(255,170,70,0.13)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ox, oy, cell * cols, cell * rows);

  drawGate(ctx, s, centre(s.maze.exit), cell, ox, oy, cols, rows);
  drawPlayer(ctx, s, ox, oy, cell);
  drawObjectiveBanner(ctx, s, ox, oy, cell * cols);
}

// One-line objective pill across the top of the maze: the whole game in a
// sentence, legible even when the screenshot is shrunk to a thumbnail.
function drawObjectiveBanner(ctx, s, ox, oy, mazeW) {
  if (s.screen !== 'playing') return;
  const open = s.seedsHeld >= SEEDS_TO_UNLOCK;
  const left = SEEDS_TO_UNLOCK - s.seedsHeld;
  const msg = open
    ? '★★★  GATE OPEN — RUN TO THE EXIT ★'
    : `${'★'.repeat(s.seedsHeld)}${'○'.repeat(left)}  FIND ${left} MORE SUN-SEED${left === 1 ? '' : 'S'} TO OPEN THE EXIT`;
  const w = Math.min(600, mazeW - 24), h = 44;
  const x = ox + (mazeW - w) / 2, y = oy + 10;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(21,10,51,0.9)'; ctx.fill();
  ctx.strokeStyle = open ? '#4ade80' : '#ff6b4a'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, msg, x + w / 2, y + h / 2 + 1, 20, open ? '#bbf7d0' : '#ffe3a1', 'center', '800');
}

function drawGate(ctx, s, c, cell, ox, oy, cols, rows) {
  const open = s.seedsHeld >= SEEDS_TO_UNLOCK;
  const w = cell * 1.3, h = cell * 1.55;

  // Beacon beam shooting up from the gate — the way out advertises itself.
  const beamTop = Math.max(oy + 4, c.y - cell * 3.8);
  const beam = ctx.createLinearGradient(0, beamTop, 0, c.y);
  beam.addColorStop(0, open ? 'rgba(74,222,128,0)' : 'rgba(251,191,36,0)');
  beam.addColorStop(1, open ? 'rgba(74,222,128,0.72)' : 'rgba(251,191,36,0.68)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(c.x - cell * 1.2, beamTop);
  ctx.lineTo(c.x + cell * 1.2, beamTop);
  ctx.lineTo(c.x + cell * 0.3, c.y);
  ctx.lineTo(c.x - cell * 0.3, c.y);
  ctx.closePath(); ctx.fill();

  // Halo so the way out is worth finding — and findable.
  const halo = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, cell * 2.1);
  halo.addColorStop(0, open ? 'rgba(74,222,128,0.8)' : 'rgba(251,191,36,0.6)');
  halo.addColorStop(1, 'rgba(74,222,128,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(c.x, c.y, cell * 2.1, 0, Math.PI * 2); ctx.fill();

  // Indigo arch with a glowing door, oversized so it reads from across the maze.
  ctx.fillStyle = '#312e81';
  roundRect(ctx, c.x - w / 2, c.y - h / 2, w, h, w * 0.42); ctx.fill();
  ctx.strokeStyle = open ? '#4ade80' : '#fbbf24'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = open ? '#4ade80' : '#fbbf24';
  roundRect(ctx, c.x - w * 0.34, c.y - h * 0.38, w * 0.68, h * 0.82, w * 0.3); ctx.fill();
  ctx.fillStyle = open ? '#ecfdf5' : '#fff7d6';
  roundRect(ctx, c.x - w * 0.16, c.y - h * 0.28, w * 0.32, h * 0.66, w * 0.16); ctx.fill();
  if (!open) {
    // Chains + padlock: locked until three sun-seeds wake it.
    ctx.strokeStyle = '#150a33'; ctx.lineWidth = Math.max(4, cell * 0.14);
    ctx.beginPath();
    ctx.moveTo(c.x - w * 0.44, c.y - h * 0.24); ctx.lineTo(c.x + w * 0.44, c.y + h * 0.2);
    ctx.moveTo(c.x + w * 0.44, c.y - h * 0.24); ctx.lineTo(c.x - w * 0.44, c.y + h * 0.2);
    ctx.stroke();
    ctx.fillStyle = '#150a33';
    roundRect(ctx, c.x - cell * 0.24, c.y - cell * 0.06, cell * 0.48, cell * 0.44, cell * 0.1); ctx.fill();
    text(ctx, '🔒', c.x, c.y + cell * 0.17, Math.max(16, cell * 0.58), '#ffffff');
  }

  // EXIT pill above the arch, clamped inside the maze.
  const left = SEEDS_TO_UNLOCK - s.seedsHeld;
  const pillText = open ? '★ EXIT ★' : `EXIT 🔒 ${left} SEED${left === 1 ? '' : 'S'}`;
  ctx.font = '800 17px system-ui, sans-serif';
  const pw = Math.max(104, ctx.measureText(pillText).width + 30), ph = 32;
  const px = Math.max(ox + 4, Math.min(ox + cell * cols - pw - 4, c.x - pw / 2));
  const py = Math.max(oy + 4, Math.min(oy + cell * rows - ph - 4, c.y - h / 2 - ph - 8));
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = open ? '#16a34a' : '#b45309'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, pillText, px + pw / 2, py + ph / 2 + 1, 17, '#ffffff', 'center', '800');
}

function drawPlayer(ctx, s, ox, oy, cell) {
  const cx = ox + (s.px + 0.5) * cell;
  const cy = oy + (s.py + 0.5) * cell + Math.sin(s.clock * 6) * (s.moving ? cell * 0.03 : cell * 0.015);
  const r = cell * 0.44;
  // Pulsing ring: "you are here", visible from any thumbnail.
  ctx.strokeStyle = 'rgba(34,211,238,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * (0.58 + 0.07 * Math.sin(s.clock * 5)), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * (0.68 + 0.07 * Math.sin(s.clock * 5)), 0, Math.PI * 2);
  ctx.stroke();
  // Cyan cloak with a white keyline.
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.25);
  ctx.quadraticCurveTo(cx + r * 1.15, cy + r * 0.2, cx + r * 0.85, cy + r * 1.15);
  ctx.quadraticCurveTo(cx, cy + r * 0.8, cx - r * 0.85, cy + r * 1.15);
  ctx.quadraticCurveTo(cx - r * 1.15, cy + r * 0.2, cx, cy - r * 1.25);
  ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  // Hood + face.
  ctx.fillStyle = '#0e7490';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.55, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath(); ctx.arc(cx + s.face.x * r * 0.16, cy - r * 0.45 + s.face.y * r * 0.1, r * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#150a33';
  ctx.beginPath();
  ctx.arc(cx + s.face.x * r * 0.22 - r * 0.14, cy - r * 0.48, Math.max(1.6, r * 0.08), 0, Math.PI * 2);
  ctx.arc(cx + s.face.x * r * 0.22 + r * 0.14, cy - r * 0.48, Math.max(1.6, r * 0.08), 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, swung toward the facing direction.
  const lx = cx + (s.face.x * 0.9 + 0.55) * r, ly = cy + r * 0.35 + s.face.y * r * 0.4;
  ctx.strokeStyle = '#431407'; ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy + r * 0.1); ctx.lineTo(lx, ly - r * 0.42); ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  roundRect(ctx, lx - r * 0.32, ly - r * 0.45, r * 0.64, r * 0.84, r * 0.16); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = Math.max(1.8, r * 0.1);
  roundRect(ctx, lx - r * 0.32, ly - r * 0.45, r * 0.64, r * 0.84, r * 0.16); ctx.stroke();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,4,32,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = '#1e0f45'; ctx.fill();
  ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 4; ctx.stroke();
}

function drawTitle(ctx, s) {
  panel(ctx, 240, 72, 800, 576);
  // Sunburst rays behind the title, clipped to the panel.
  ctx.save();
  roundRect(ctx, 240, 72, 800, 576, 20); ctx.clip();
  ctx.fillStyle = 'rgba(255,122,77,0.10)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    ctx.beginPath();
    ctx.moveTo(640, 150);
    ctx.lineTo(640 + Math.cos(a) * 620, 150 + Math.sin(a) * 620);
    ctx.lineTo(640 + Math.cos(a + 0.13) * 620, 150 + Math.sin(a + 0.13) * 620);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  text(ctx, '🏮 LANTERNWICK', 640, 138, 62, '#ffe3a1', 'center', '800');
  text(ctx, '— THE SUNKEN HEDGE —', 640, 188, 24, '#ff8a5c', 'center', '800');
  text(ctx, 'Carry your lantern through five coral hedge-gardens at dusk.', 640, 230, 20, '#ffffff');
  text(ctx, 'Gather 3 sun-seeds ★ to wake the glowing EXIT gate, then escape', 640, 262, 20, '#ffffff');
  text(ctx, 'before your oil runs out. The map fills in as you walk.', 640, 294, 20, '#ffffff');

  const rows = [
    ['Arrows / WASD', 'walk the hedge (hold to keep going)'],
    ['Click a corridor', 'pathfind and walk there · D-pad too'],
    ['C = chalk · Shift = dash', 'mark dead ends · dash costs oil'],
    ['Thorns −oil · puddles slow', 'wrong turns cost — watch the meter'],
    ['Timed + counted run', 'fewer steps, faster feet, more stars'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 320, 324 + i * 25, 17.5, '#ffd166', 'left', '800');
    text(ctx, b, 612, 324 + i * 25, 17.5, '#e0e7ff', 'left', '600');
  });

  text(ctx, 'CHOOSE A GARDEN (keys 1–5)', 640, 448, 15, '#a5b4fc', 'center', '800');
  TITLE_LEVEL_BOXES.forEach((b, i) => {
    const selected = i === s.levelIndex;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = selected ? '#d63c2a' : '#2b1b63'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : '#7c6cf0'; ctx.lineWidth = selected ? 3.5 : 1.8; ctx.stroke();
    text(ctx, String(i + 1), b.x + b.w / 2, b.y + 24, 28, '#ffffff', 'center', '800');
    text(ctx, `${LEVELS[i].cols}×${LEVELS[i].rows}`, b.x + b.w / 2, b.y + 52, 15, '#e0e7ff');
  });

  roundRect(ctx, TITLE_START.x, TITLE_START.y, TITLE_START.w, TITLE_START.h, 14);
  ctx.fillStyle = '#ff6b4a'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `▶  ENTER ${LEVELS[s.levelIndex].name.toUpperCase()}`, 640, TITLE_START.y + 28, 21, '#ffffff', 'center', '800');
}

function drawOverlay(ctx, title, lines, button) {
  panel(ctx, 320, 200, 640, 320);
  text(ctx, title, 640, 278, 42, '#ffe3a1', 'center', '800');
  lines.forEach((line, i) => text(ctx, line, 640, 342 + i * 36, 19, '#ffffff'));
  roundRect(ctx, 480, 432, 320, 56, 12);
  ctx.fillStyle = '#ff6b4a'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, button, 640, 461, 20, '#ffffff', 'center', '800');
}

function statRow(ctx, labelText, value, y) {
  text(ctx, labelText, 480, y, 20, '#a5b4fc', 'left', '700');
  text(ctx, value, 800, y, 24, '#ffffff', 'right', '800');
}

function stars(ctx, count, cx, y, size = 48) {
  for (let i = 0; i < 3; i++) {
    text(ctx, i < count ? '★' : '☆', cx + (i - 1) * (size + 16), y, size, i < count ? '#ffd166' : '#5546b8', 'center', '800');
  }
}

function drawLevelComplete(ctx, s) {
  panel(ctx, 320, 140, 640, 440);
  text(ctx, '★ THROUGH THE EXIT!', 640, 206, 42, '#4ade80', 'center', '800');
  text(ctx, `Level ${s.levelIndex + 1} · ${s.level.name}`, 640, 250, 20, '#e0e7ff');
  stars(ctx, s.lastStars, 640, 308);
  statRow(ctx, '⏱ Time', fmtTime(s.time), 368);
  statRow(ctx, '👣 Steps', String(s.steps), 406);
  statRow(ctx, '🛢 Oil left', `${Math.ceil(s.oil)}%`, 444);
  statRow(ctx, '★ Score', String(s.score), 482);
  roundRect(ctx, 440, 508, 400, 56, 12);
  ctx.fillStyle = '#ff6b4a'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `▶ NEXT GARDEN: ${LEVELS[s.levelIndex + 1].name.toUpperCase()}`, 640, 537, 18, '#ffffff', 'center', '800');
}

function drawVictory(ctx, s) {
  panel(ctx, 280, 100, 720, 520);
  text(ctx, '🏆 THE GATE BELOW IS OPEN', 640, 168, 44, '#ffe3a1', 'center', '800');
  text(ctx, 'All five gardens walked. The lantern still burns.', 640, 216, 20, '#ffffff');
  stars(ctx, s.lastStars, 640, 282, 62);
  statRow(ctx, '⏱ Total time', fmtTime(s.totalTime), 352);
  statRow(ctx, '👣 Total steps', String(s.totalSteps), 394);
  statRow(ctx, '★ Sun-seeds gathered', String(s.totalSeeds), 436);
  statRow(ctx, '★ Final score', String(s.score), 478);
  roundRect(ctx, 460, 522, 360, 60, 12);
  ctx.fillStyle = '#ff6b4a'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '↺ PLAY AGAIN (Enter)', 640, 553, 21, '#ffffff', 'center', '800');
}
