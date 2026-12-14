// Keyboard and mouse: aiming with the mouse, charging and reeling with
// hold-and-release, jigging with W/S, and every shortcut the panel names.

import { VIEW, CAST } from './config.js';
import { clamp } from './random.js';
import {
  beginCharge, releaseCast, strike, dismissCatch, startDay,
  toggleShop, sellCreel, buyGear,
} from './world.js';
import { layoutButtons } from './hud.js';
import { setMuted, isMuted } from './audio.js';

export function attachInput(canvas, state) {
  const controls = { reelHeld: false, jig: 0 };
  const held = new Set();
  let pressHeld = false;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  }

  function buttonAt(x, y) {
    return layoutButtons(state).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  }

  function pressButton(button) {
    if (!button) return false;
    if (button.id === 'start' || button.id === 'restart') startDay(state);
    else if (button.id === 'dismiss') dismissCatch(state);
    else if (button.id === 'sell') sellCreel(state);
    else if (button.id === 'shop' || button.id === 'close-shop') toggleShop(state);
    else if (button.kind) buyGear(state, button.kind);
    else return false;
    return true;
  }

  function pressDown() {
    if (pressHeld) return;
    pressHeld = true;
    if (state.phase === 'title') { startDay(state); return; }
    if (state.phase === 'dayEnd') { startDay(state); return; }
    if (state.phase === 'caught') { dismissCatch(state); return; }
    if (state.phase === 'aim') beginCharge(state);
    else if (state.phase === 'waiting' || state.phase === 'bite') strike(state);
    else if (state.phase === 'fight') controls.reelHeld = true;
  }

  function pressUp() {
    pressHeld = false;
    controls.reelHeld = false;
    if (state.phase === 'aim' && state.charging) releaseCast(state);
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGameCoords(event);
    if (state.phase === 'aim' && x < VIEW.panelX) {
      const gripX = VIEW.anglerX + 28;
      const gripY = VIEW.dockDeckY - 84;
      const angle = Math.atan2(y - gripY, Math.max(40, x - gripX));
      state.aimAngle = clamp(angle, CAST.minAngle, CAST.maxAngle);
    }
  });

  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toGameCoords(event);
    if (pressButton(buttonAt(x, y))) return;
    if (x >= VIEW.panelX) return; // panel clicks never cast
    pressDown();
  });
  window.addEventListener('mouseup', pressUp);
  canvas.addEventListener('mouseleave', () => { controls.reelHeld = false; });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    held.add(key);
    if (key === ' ' || key === 'enter') pressDown();
    else if (key === 'b') toggleShop(state);
    else if (key === 'v') sellCreel(state);
    else if (key === '1' && state.phase === 'shop') buyGear(state, 'rod');
    else if (key === '2' && state.phase === 'shop') buyGear(state, 'bait');
    else if (key === '3' && state.phase === 'shop') buyGear(state, 'line');
    else if (key === 'm') setMuted(!isMuted());
    else if (key === 'r' && state.phase !== 'title') startDay(state);
    else if (key === 'p') {
      if (state.phase === 'paused') state.phase = state.returnPhase;
      else if (!['title', 'dayEnd'].includes(state.phase)) {
        state.returnPhase = state.phase;
        state.phase = 'paused';
      }
    }
    updateJig();
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    held.delete(key);
    if (key === ' ') pressUp();
    updateJig();
  });

  function updateJig() {
    const up = held.has('w') || held.has('arrowup');
    const down = held.has('s') || held.has('arrowdown');
    controls.jig = (down ? 1 : 0) - (up ? 1 : 0);
    // Arrow keys also nudge the aim while waiting to cast.
    if (state.phase === 'aim') {
      if (held.has('arrowup')) state.aimAngle = clamp(state.aimAngle - 0.045, CAST.minAngle, CAST.maxAngle);
      if (held.has('arrowdown')) state.aimAngle = clamp(state.aimAngle + 0.045, CAST.minAngle, CAST.maxAngle);
    }
  }

  return controls;
}
