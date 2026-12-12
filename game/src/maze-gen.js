// maze-gen.js — seeded procedural hedge mazes for Lanternwick.
// A recursive-backtracker carves a perfect maze, then "braiding" knocks out a
// fraction of dead-end walls so later gardens offer real route choices.
// Breadth-first distances from the entrance place the exit at the farthest
// cell and scatter sun-seeds, oil flasks, thorn beds and puddles at honest
// walking distances — never on the entrance, never stacked on each other.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const key = (x, y) => x + ',' + y;
export const DIRS = [
  { x: 1, y: 0, name: 'east' },
  { x: -1, y: 0, name: 'west' },
  { x: 0, y: 1, name: 'south' },
  { x: 0, y: -1, name: 'north' },
];

// Grid cells: 1 = hedge wall, 0 = corridor. Odd dimensions keep a wall border.
export function generateMaze(level) {
  const { cols, rows } = level;
  const rng = makeRng(level.seed);
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(1));

  // Recursive backtracker over the odd-coordinate cells.
  const stack = [[1, 1]];
  grid[1][1] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.x * 2, ny = cy + d.y * 2;
      if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === 1) {
        options.push([nx, ny, cx + d.x, cy + d.y]);
      }
    }
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = options[Math.floor(rng() * options.length)];
    grid[wy][wx] = 0;
    grid[ny][nx] = 0;
    stack.push([nx, ny]);
  }

  // Braid: open some dead ends into loops so routes can be chosen, not just found.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== 0) continue;
      const walls = DIRS.filter((d) => grid[y + d.y][x + d.x] === 1);
      if (walls.length === 3 && rng() < level.braid) {
        const d = walls[Math.floor(rng() * walls.length)];
        const nx = x + d.x, ny = y + d.y;
        if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1) grid[ny][nx] = 0;
      }
    }
  }

  const start = { x: 1, y: 1 };
  const dist = bfsDistances(grid, cols, rows, start);

  // Exit: the corridor cell farthest (by walking) from the entrance.
  let exit = start, best = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y][x] === 0 && dist[key(x, y)] > best) { best = dist[key(x, y)]; exit = { x, y }; }
    }
  }

  const taken = new Set([key(start.x, start.y), key(exit.x, exit.y)]);
  const corridors = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] === 0 && !taken.has(key(x, y))) corridors.push({ x, y, d: dist[key(x, y)] ?? 0 });
    }
  }
  const shuffled = corridors.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Sun-seeds sit at spread-out walking distances so the gate hunt crosses
  // the whole garden instead of clustering near the entrance.
  const byDistance = corridors.slice().sort((a, b) => a.d - b.d);
  const seeds = [];
  for (const frac of [0.38, 0.62, 0.85]) {
    const target = best * frac;
    let pick = null, pickGap = Infinity;
    for (const c of byDistance) {
      if (taken.has(key(c.x, c.y))) continue;
      const gap = Math.abs(c.d - target);
      if (gap < pickGap) { pickGap = gap; pick = c; }
    }
    if (pick) { seeds.push({ x: pick.x, y: pick.y, taken: false }); taken.add(key(pick.x, pick.y)); }
  }

  const scatter = (count, minDist) => {
    const out = [];
    for (const c of shuffled) {
      if (out.length >= count) break;
      if (taken.has(key(c.x, c.y)) || c.d < minDist) continue;
      out.push({ x: c.x, y: c.y });
      taken.add(key(c.x, c.y));
    }
    return out;
  };

  return {
    cols, rows, grid, start, exit, dist,
    solutionLength: best,
    seeds,
    flasks: scatter(level.flasks, 6).map((f) => ({ ...f, taken: false })),
    thorns: new Set(scatter(level.thorns, 5).map((c) => key(c.x, c.y))),
    puddles: new Set(scatter(level.puddles, 4).map((c) => key(c.x, c.y))),
  };
}

export function bfsDistances(grid, cols, rows, from) {
  const dist = { [key(from.x, from.y)]: 0 };
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    for (const d of DIRS) {
      const nx = c.x + d.x, ny = c.y + d.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx] !== 0 || dist[key(nx, ny)] !== undefined) continue;
      dist[key(nx, ny)] = dist[key(c.x, c.y)] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// Shortest walking path from `from` to `to` (list of cells, excluding `from`),
// or null when unreachable. Powers click-to-move and the demo staging.
export function findPath(maze, from, to) {
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    if (c.x === to.x && c.y === to.y) break;
    for (const d of DIRS) {
      const nx = c.x + d.x, ny = c.y + d.y;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      if (maze.grid[ny][nx] !== 0 || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), c);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return null;
  const path = [];
  let cur = to;
  while (cur && !(cur.x === from.x && cur.y === from.y)) {
    path.unshift({ x: cur.x, y: cur.y });
    cur = prev.get(key(cur.x, cur.y));
  }
  return path;
}
