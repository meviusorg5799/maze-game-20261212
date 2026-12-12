// input.js — keyboard and mouse for Lanternwick. Arrow keys / WASD hold to
// walk; C drops chalk, Shift dashes, P pauses, R restarts, M mutes, Enter
// confirms screens, 1–5 pick a garden on the title screen. The mouse clicks
// a corridor to walk there (pathfound), or presses the on-screen buttons
// and D-pad drawn by hud.js. Handlers are supplied by main.js.

import { BUTTONS, VIEW } from './hud.js';

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};
const BUTTON_DIRS = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};

export function attachInput(canvas, handlers) {
  const held = new Map(); // code -> direction, most recent last

  const pushDir = () => {
    const dirs = [...held.values()];
    handlers.setHeldDir(dirs.length ? dirs[dirs.length - 1] : null);
  };

  window.addEventListener('keydown', (ev) => {
    handlers.unlockAudio();
    if (KEY_DIRS[ev.code]) {
      ev.preventDefault();
      if (!ev.repeat) { held.set(ev.code, KEY_DIRS[ev.code]); pushDir(); }
      return;
    }
    if (ev.repeat) return;
    if (ev.code === 'Space') { ev.preventDefault(); handlers.confirm(); }
    else if (ev.code === 'Enter') handlers.confirm();
    else if (ev.code === 'KeyC') handlers.chalk();
    else if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') handlers.dash();
    else if (ev.code === 'KeyP' || ev.code === 'Escape') handlers.pause();
    else if (ev.code === 'KeyR') handlers.restart();
    else if (ev.code === 'KeyM') handlers.mute();
    else if (/^Digit[1-5]$/.test(ev.code)) handlers.pickLevel(Number(ev.code.slice(5)) - 1);
  });

  window.addEventListener('keyup', (ev) => {
    if (held.delete(ev.code)) pushDir();
  });
  window.addEventListener('blur', () => { held.clear(); pushDir(); });

  const toView = (ev) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * VIEW.w,
      y: ((ev.clientY - r.top) / r.height) * VIEW.h,
    };
  };

  canvas.addEventListener('pointerdown', (ev) => {
    handlers.unlockAudio();
    const p = toView(ev);
    const button = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (button) {
      if (BUTTON_DIRS[button.id]) {
        held.set('button:' + button.id, BUTTON_DIRS[button.id]);
        pushDir();
      } else {
        handlers.button(button.id);
      }
      return;
    }
    handlers.click(p.x, p.y);
  });

  const releaseButtons = () => {
    let changed = false;
    for (const code of [...held.keys()]) {
      if (code.startsWith('button:')) { held.delete(code); changed = true; }
    }
    if (changed) pushDir();
  };
  canvas.addEventListener('pointerup', releaseButtons);
  canvas.addEventListener('pointerleave', releaseButtons);
}
