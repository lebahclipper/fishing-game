// Lantern Cove — entry point. Wires the canvas, the world, input and
// rendering together and runs the frame loop. Everything else has its
// own file: config, species, fish, world, render, hud, input, audio.

import { VIEW } from './config.js';
import { seedFromLocation } from './random.js';
import { createWorld, updateWorld } from './world.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { applyShotStage } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

const state = createWorld(seedFromLocation());
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShotStage(state, shot);

const controls = attachInput(canvas, state);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  updateWorld(state, dt, controls);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
