// levels.js — the five hedge-gardens of Lanternwick, smallest to sunken-deep.
// Each level is a seeded procedural maze: same seed, same garden, every run.
// Bigger gardens braid in more loops (route choices), more thorn beds and
// puddles (wrong turns cost oil), and a tighter oil budget per step.

export const LEVELS = [
  {
    name: 'The Outer Hedge',
    cols: 17, rows: 11, seed: 1201,
    braid: 0.06, thorns: 3, puddles: 2, flasks: 2,
    oil: 100, chalk: 10,
    blurb: 'Learn the lantern. 3 sun-seeds wake the gate.',
  },
  {
    name: 'Mothlight Rows',
    cols: 21, rows: 13, seed: 2407,
    braid: 0.10, thorns: 6, puddles: 4, flasks: 3,
    oil: 100, chalk: 10,
    blurb: 'Loops appear. Mark your turns with chalk (C).',
  },
  {
    name: 'The Sunken Hedge',
    cols: 25, rows: 15, seed: 3613,
    braid: 0.14, thorns: 10, puddles: 6, flasks: 3,
    oil: 100, chalk: 12,
    blurb: 'Thorns drink oil. Dash (Shift) past them.',
  },
  {
    name: 'Widow’s Orchard Maze',
    cols: 29, rows: 17, seed: 4817,
    braid: 0.18, thorns: 15, puddles: 9, flasks: 4,
    oil: 100, chalk: 12,
    blurb: 'Wide braided dark. Trust your filled map.',
  },
  {
    name: 'The Gate Below',
    cols: 33, rows: 19, seed: 6029,
    braid: 0.22, thorns: 21, puddles: 12, flasks: 5,
    oil: 100, chalk: 14,
    blurb: 'The last garden. Carry the light down.',
  },
];

export const SEEDS_TO_UNLOCK = 3;
