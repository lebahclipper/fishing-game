// Painting Lantern Cove: sky and water that change with the hour,
// the dock and angler, the line under tension, and everything that splashes.

import { VIEW, SPOTS } from './config.js';
import { clamp, lerp } from './random.js';
import { rodTip, fightFishX } from './world.js';
import { drawFish, fishPixelLength } from './render-fish.js';

const SKY_KEYS = [
  { hour: 6, top: '#2e4a7a', mid: '#e88ca0', low: '#ffd9a0', waterTop: '#3d7ea6', waterDeep: '#173f5c', sun: '#ffb36b', dark: 0.35 },
  { hour: 8.5, top: '#4a90c4', mid: '#9fd3e8', low: '#fdf3d8', waterTop: '#4fa8c9', waterDeep: '#1d5a7d', sun: '#fff3c4', dark: 0 },
  { hour: 13, top: '#3d84c6', mid: '#a5dcf2', low: '#eafaf2', waterTop: '#46a5c4', waterDeep: '#1a567a', sun: '#ffffff', dark: 0 },
  { hour: 17, top: '#4a6fae', mid: '#f2b880', low: '#ffe3ae', waterTop: '#4d8fb4', waterDeep: '#1c4a68', sun: '#ffd27a', dark: 0.08 },
  { hour: 19, top: '#33356e', mid: '#e2703a', low: '#ffb36b', waterTop: '#3a6a96', waterDeep: '#142f4c', sun: '#ff8c42', dark: 0.42 },
  { hour: 20, top: '#1c2148', mid: '#6b4a7a', low: '#e88ca0', waterTop: '#2a4a72', waterDeep: '#0e2438', sun: '#ff7a59', dark: 0.62 },
];

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function paletteForHour(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (hour >= SKY_KEYS[i].hour && hour <= SKY_KEYS[i + 1].hour) {
      a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break;
    }
  }
  const t = clamp((hour - a.hour) / Math.max(0.001, b.hour - a.hour), 0, 1);
  return {
    top: mixColor(a.top, b.top, t),
    mid: mixColor(a.mid, b.mid, t),
    low: mixColor(a.low, b.low, t),
    waterTop: mixColor(a.waterTop, b.waterTop, t),
    waterDeep: mixColor(a.waterDeep, b.waterDeep, t),
    sun: mixColor(a.sun, b.sun, t),
    dark: lerp(a.dark, b.dark, t),
  };
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.waterY);

  // Sun travelling its arc; low and huge at dawn and dusk.
  const t = clamp((state.hour - 6) / 14, 0, 1);
  const sunX = lerp(150, 830, t);
  const sunY = VIEW.waterY - 26 - Math.sin(t * Math.PI) * 218;
  const sunR = 30 + (1 - Math.sin(t * Math.PI)) * 22;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR * 4.2);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255, 210, 140, 0.45)');
  glow.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 4.2, sunY - sunR * 4.2, sunR * 8.4, sunR * 8.4);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();

  // Layered ridges and a pine shoreline.
  ctx.fillStyle = 'rgba(70, 96, 140, 0.55)';
  ridge(ctx, 252, 46, 0.011, 1.7);
  ctx.fillStyle = 'rgba(46, 82, 92, 0.8)';
  ridge(ctx, 292, 34, 0.017, 4.2);
  ctx.fillStyle = '#274d43';
  ctx.fillRect(0, VIEW.waterY - 16, VIEW.sceneWidth, 16);
  for (let x = 6; x < VIEW.sceneWidth; x += 26) {
    const h = 34 + ((x * 37) % 29);
    pine(ctx, x + ((x * 13) % 9), VIEW.waterY - 12, h);
  }

  // Drifting clouds and the odd bird.
  ctx.fillStyle = 'rgba(255, 244, 230, 0.52)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 263 + state.time * (4 + i)) % (VIEW.sceneWidth + 240)) - 120;
    const cy = 62 + i * 30;
    cloud(ctx, cx, cy, 26 + i * 5);
  }
  ctx.strokeStyle = 'rgba(30, 44, 64, 0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const bx = ((state.time * 22 + i * 310) % (VIEW.sceneWidth + 160)) - 80;
    const by = 92 + i * 26 + Math.sin(state.time * 2 + i) * 5;
    const flap = Math.sin(state.time * 9 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx, by - 4, bx + 2, by);
    ctx.quadraticCurveTo(bx + 6, by - 4, bx + 15, by + flap);
    ctx.stroke();
  }
  return { sunX, sunY };
}

function ridge(ctx, baseY, amp, freq, phase) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.sceneWidth; x += 16) {
    ctx.lineTo(x, baseY - Math.abs(Math.sin(x * freq + phase)) * amp);
  }
  ctx.lineTo(VIEW.sceneWidth, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.52, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.14, r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.12, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWater(ctx, state, pal, sun) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, mixColor('#2a6a94', '#123a56', pal.dark));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.sceneWidth, VIEW.height - VIEW.waterY);

  // Sun glitter path on the surface.
  ctx.fillStyle = 'rgba(255, 224, 160, 0.5)';
  for (let i = 0; i < 46; i += 1) {
    const y = VIEW.waterY + 4 + (i % 9) * 7;
    const spread = 26 + (y - VIEW.waterY) * 1.5;
    const x = sun.sunX + Math.sin(i * 12.9898 + Math.floor(state.time * 3)) * spread;
    ctx.fillRect(x, y, 14 + (i % 4) * 7, 2.4);
  }
  // God rays slanting into the deep.
  ctx.fillStyle = `rgba(190, 230, 255, ${0.1 - pal.dark * 0.07})`;
  for (let i = 0; i < 5; i += 1) {
    const x = 300 + i * 140 + Math.sin(state.time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 44, VIEW.waterY);
    ctx.lineTo(x + 130, VIEW.height);
    ctx.lineTo(x + 40, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Lake bed, rocks and weed.
  ctx.fillStyle = mixColor('#8a7a52', '#3a3428', pal.dark);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.sceneWidth; x += 32) {
    ctx.lineTo(x, VIEW.lakeBottomY - 18 - Math.abs(Math.sin(x * 0.013)) * 26);
  }
  ctx.lineTo(VIEW.sceneWidth, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 100, 110, 0.9)';
  for (const [x, r] of [[330, 30], [560, 22], [760, 40], [880, 26]]) {
    ctx.beginPath(); ctx.ellipse(x, VIEW.lakeBottomY - 16, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46, 120, 84, 0.85)';
  ctx.lineWidth = 4;
  for (let x = 250; x < VIEW.sceneWidth; x += 34) {
    const h = 52 + ((x * 29) % 66);
    const sway = Math.sin(state.time * 1.3 + x) * 7;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.lakeBottomY - 12);
    ctx.quadraticCurveTo(x + sway, VIEW.lakeBottomY - h * 0.6, x + sway * 1.6, VIEW.lakeBottomY - h);
    ctx.stroke();
  }
}

function drawSpots(ctx, state) {
  // Reeds on the bank.
  ctx.strokeStyle = '#3f7a4a';
  ctx.lineWidth = 4;
  for (let x = 238; x < 448; x += 17) {
    const h = 58 + ((x * 41) % 44);
    const sway = Math.sin(state.time * 1.6 + x * 0.4) * 5;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY + 26);
    ctx.quadraticCurveTo(x + sway, VIEW.waterY - h * 0.5, x + sway * 1.7, VIEW.waterY - h);
    ctx.stroke();
    if (x % 51 < 17) {
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath();
      ctx.ellipse(x + sway * 1.7, VIEW.waterY - h + 12, 4.5, 13, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lily pads with two blooms.
  for (let i = 0; i < 9; i += 1) {
    const x = 478 + i * 26 + ((i * 53) % 17);
    const y = VIEW.waterY + 3 + Math.sin(state.time * 1.8 + i * 1.7) * 2.2;
    ctx.fillStyle = i % 2 ? '#3e8a52' : '#357a47';
    ctx.beginPath();
    ctx.ellipse(x, y, 27, 8.5, 0, 0.25, Math.PI * 2 - 0.25);
    ctx.fill();
    if (i === 2 || i === 6) {
      ctx.fillStyle = '#f6a8c8';
      for (let p = 0; p < 5; p += 1) {
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(p * 1.26) * 6, y - 6 + Math.sin(p * 1.26) * 3, 6, 4, p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x, y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The deep hole: a darker bowl with rising bubbles.
  const grad = ctx.createRadialGradient(818, VIEW.lakeBottomY - 90, 10, 818, VIEW.lakeBottomY - 90, 190);
  grad.addColorStop(0, 'rgba(6, 24, 44, 0.55)');
  grad.addColorStop(1, 'rgba(6, 24, 44, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(620, VIEW.waterY + 120, 332, VIEW.height - VIEW.waterY - 120);

  // Spot names etched along the surface, quiet but readable.
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const spot of SPOTS) {
    const cx = (Math.max(spot.fromX, 232) + spot.toX) / 2;
    ctx.fillStyle = 'rgba(8, 30, 48, 0.45)';
    const w = ctx.measureText(spot.name).width + 22;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, VIEW.waterY + 10, w, 24, 12); ctx.fill();
    ctx.fillStyle = 'rgba(240, 248, 255, 0.95)';
    ctx.fillText(spot.name, cx, VIEW.waterY + 27);
  }
}

function drawDockAndAngler(ctx, state, pal) {
  // Pilings and planks.
  ctx.fillStyle = '#5d4630';
  for (const x of [26, 96, 168, 214]) ctx.fillRect(x, VIEW.dockDeckY, 13, 190);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(0, VIEW.dockDeckY, 238, 13);
  ctx.fillStyle = '#77572f';
  for (let x = 4; x < 238; x += 34) ctx.fillRect(x, VIEW.dockDeckY, 3, 13);
  ctx.fillRect(0, VIEW.dockDeckY + 13, 238, 5);

  // Lantern post: lit at dawn and dusk, the cove's namesake.
  const lit = pal.dark > 0.12;
  ctx.fillStyle = '#4c3a26';
  ctx.fillRect(52, VIEW.dockDeckY - 118, 8, 118);
  ctx.fillRect(52, VIEW.dockDeckY - 118, 34, 7);
  if (lit) {
    const glow = ctx.createRadialGradient(84, VIEW.dockDeckY - 94, 2, 84, VIEW.dockDeckY - 94, 86);
    glow.addColorStop(0, 'rgba(255, 196, 92, 0.85)');
    glow.addColorStop(1, 'rgba(255, 196, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, VIEW.dockDeckY - 182, 172, 176);
  }
  ctx.fillStyle = lit ? '#ffcf7a' : '#c8b490';
  ctx.beginPath(); ctx.roundRect(74, VIEW.dockDeckY - 108, 20, 27, 4); ctx.fill();
  ctx.strokeStyle = '#3c2d1c'; ctx.lineWidth = 2.5;
  ctx.strokeRect(74, VIEW.dockDeckY - 108, 20, 27);
  ctx.beginPath(); ctx.moveTo(70, VIEW.dockDeckY - 108); ctx.lineTo(98, VIEW.dockDeckY - 108); ctx.stroke();

  // Creel basket beside the angler, fuller as the day goes well.
  ctx.fillStyle = '#a87f4a';
  ctx.beginPath();
  ctx.moveTo(96, VIEW.dockDeckY - 4);
  ctx.lineTo(104, VIEW.dockDeckY - 30);
  ctx.lineTo(140, VIEW.dockDeckY - 30);
  ctx.lineTo(148, VIEW.dockDeckY - 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7d5c30'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 2, VIEW.dockDeckY - 12 - i * 8);
    ctx.lineTo(144 - i * 2, VIEW.dockDeckY - 12 - i * 8);
    ctx.stroke();
  }
  if (state.catches.length > 0) {
    const last = state.catches[state.catches.length - 1];
    drawFish(ctx, { ...lastSpecies(state), }, 122, VIEW.dockDeckY - 34, 46, 1, state.time * 2, { tilt: -0.5 });
  }

  drawAngler(ctx, state);
}

function lastSpecies(state) {
  const last = state.catches[state.catches.length - 1];
  return state.shoals.find((f) => f.species.id === last.speciesId)?.species || state.shoals[0].species;
}

function drawAngler(ctx, state) {
  const x = VIEW.anglerX;
  const deck = VIEW.dockDeckY;
  const lean = state.phase === 'fight' && state.fight
    ? clamp(state.fight.tension / 100, 0, 1) * 0.16
    : state.charging ? -state.charge * 0.12 : 0.03;
  ctx.save();
  ctx.translate(x, deck);
  ctx.rotate(lean);
  // Legs and boots.
  ctx.fillStyle = '#3d4a63';
  ctx.fillRect(-13, -52, 11, 48);
  ctx.fillRect(3, -52, 11, 48);
  ctx.fillStyle = '#2c2318';
  ctx.fillRect(-16, -6, 17, 7);
  ctx.fillRect(2, -6, 18, 7);
  // Coat.
  ctx.fillStyle = '#c4552e';
  ctx.beginPath();
  ctx.moveTo(-17, -50);
  ctx.quadraticCurveTo(-20, -96, -8, -106);
  ctx.lineTo(14, -106);
  ctx.quadraticCurveTo(22, -80, 17, -50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8431f';
  ctx.fillRect(-17, -58, 35, 7);
  // Head and wide hat.
  ctx.fillStyle = '#eebd93';
  ctx.beginPath(); ctx.arc(3, -118, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3b959';
  ctx.beginPath(); ctx.ellipse(3, -127, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1, -132, 13, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-11, -130, 26, 4);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c4552e';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -98); ctx.lineTo(30, -82); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -92); ctx.lineTo(24, -74); ctx.stroke();
  ctx.fillStyle = '#eebd93';
  ctx.beginPath(); ctx.arc(30, -82, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself, bending with the fight.
  const tip = rodTip(state);
  const grip = { x: x + 28, y: deck - 84 };
  const bend = state.phase === 'fight' && state.fight ? clamp(state.fight.tension / 100, 0, 1) : 0;
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo(
    (grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 8 + bend * 26,
    tip.x, tip.y + bend * 30,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#39424e';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 3.4, 0, Math.PI * 2); ctx.fill();
  return { ...tip, y: tip.y + bend * 30 };
}

function drawLineAndLure(ctx, state, tip) {
  const fight = state.phase === 'fight' ? state.fight : null;
  let target = null;
  if (fight) {
    target = { x: fightFishX(state) - fishPixelLength(fight.info.lengthCm) * 0.42, y: VIEW.waterY + fight.depth };
  } else if (state.lure) {
    target = { x: state.lure.x, y: state.lure.y };
  }
  if (!target) {
    // Idle: line dangles from the tip with the lure swinging.
    const sway = Math.sin(state.time * 1.7) * 9;
    target = { x: tip.x + 6 + sway, y: tip.y + 74 };
  }
  const tension = fight ? fight.tension / 100 : 0;
  const sag = fight ? (1 - tension) * 46 : 26;
  const vibrate = fight && fight.tension > 78 ? Math.sin(state.time * 60) * 2.2 : 0;
  ctx.strokeStyle = fight && fight.tension > 85 ? 'rgba(255, 120, 90, 0.95)' : 'rgba(245, 250, 255, 0.9)';
  ctx.lineWidth = fight ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag + vibrate, target.x, target.y);
  ctx.stroke();

  if (!fight) {
    // The glow-grub lure: red head, gold body, a hook's curve.
    ctx.save();
    ctx.translate(target.x, target.y);
    ctx.rotate(state.phase === 'casting' ? 0.7 : Math.sin(state.time * 3) * 0.3);
    ctx.fillStyle = '#e2452e';
    ctx.beginPath(); ctx.arc(0, -4, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b93e';
    ctx.beginPath(); ctx.ellipse(0, 4, 4.6, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d7dee5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(2, 13, 5, -0.4, 2.4); ctx.stroke();
    ctx.restore();
    if (state.lure && state.lure.inWater) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(state.lure.x, VIEW.waterY);
      ctx.lineTo(state.lure.x, state.lure.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  return target;
}

function drawAimGuide(ctx, state, tip) {
  if (state.phase !== 'aim') return;
  const power = 258 + (state.charging ? state.charge : 0.45) * 386;
  let x = tip.x; let y = tip.y;
  let vx = Math.cos(state.aimAngle) * power;
  let vy = Math.sin(state.aimAngle) * power;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 26; i += 1) {
    const dt = 0.075;
    vy += 640 * dt; x += vx * dt; y += vy * dt;
    if (y > VIEW.waterY) break;
    if (i % 2 === 0) {
      ctx.beginPath(); ctx.arc(x, y, 3.4 - i * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (y >= VIEW.waterY) {
    ctx.strokeStyle = 'rgba(255, 214, 110, 0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(clamp(x, 214, VIEW.sceneWidth - 18), VIEW.waterY + 3, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawScene(ctx, state) {
  const pal = paletteForHour(state.hour);
  const sun = drawSky(ctx, state, pal);
  drawWater(ctx, state, pal, sun);
  drawSpots(ctx, state);

  // Ambient shoals under the surface.
  for (const fish of state.shoals) {
    if (!fish.visible) continue;
    const len = fishPixelLength(fish.species.lengthCm[1] * 0.8) * fish.scale;
    drawFish(ctx, fish.species, fish.x,
      VIEW.waterY + fish.depth + Math.sin(fish.phase) * fish.wobble,
      len, fish.dir, fish.phase, { alpha: 0.82 });
  }

  // Ripples and splash particles.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  for (const r of state.ripples) {
    ctx.globalAlpha = 1 - r.age / r.life;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, VIEW.waterY + 3, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of state.particles) {
    ctx.fillStyle = p.kind === 'drop' ? 'rgba(235, 248, 255, 0.92)' : 'rgba(210, 240, 255, 0.6)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }

  drawDockAndAngler(ctx, state, pal);
  const tip = rodTip(state);
  const bend = state.phase === 'fight' && state.fight ? clamp(state.fight.tension / 100, 0, 1) * 30 : 0;
  drawAimGuide(ctx, state, { x: tip.x, y: tip.y + bend });
  drawLineAndLure(ctx, state, { x: tip.x, y: tip.y + bend });

  // The hooked fish, fighting at the end of the line.
  if (state.phase === 'fight' && state.fight) {
    const fight = state.fight;
    const len = fishPixelLength(fight.info.lengthCm);
    const fx = fightFishX(state);
    const fy = VIEW.waterY + fight.depth + Math.sin(state.time * 7) * 4;
    const tilt = fight.mood === 'run' ? 0.12 : fight.mood === 'tired' ? -0.34 : -0.16;
    drawFish(ctx, fight.info.species, fx, fy, len, -1, state.time * 1.6, { hooked: true, tilt });
    if (fight.depth < 90) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 10; i += 1) {
        const px = fx + Math.sin(i * 7.3 + state.time * 9) * len * 0.4;
        ctx.beginPath(); ctx.arc(px, VIEW.waterY + 2 - Math.abs(Math.sin(i + state.time * 6)) * 16, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // The bite: an eruption and a huge exclamation that reads at a glance.
  if (state.phase === 'bite' && state.lure) {
    const x = state.lure.x;
    const pulse = 1 + Math.sin(state.time * 18) * 0.14;
    ctx.save();
    ctx.translate(x, VIEW.waterY - 64);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = '#8a4a12';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a2d08';
    ctx.font = '900 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 15);
    ctx.restore();
  }

  // Dusk fireflies once the lanterns matter.
  if (pal.dark > 0.3) {
    ctx.fillStyle = 'rgba(255, 230, 150, 0.9)';
    for (let i = 0; i < 22; i += 1) {
      const x = 240 + ((i * 167) % 680) + Math.sin(state.time * 0.9 + i * 2.4) * 22;
      const y = VIEW.waterY - 30 - ((i * 53) % 90) + Math.cos(state.time * 1.3 + i) * 12;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2 + i * 1.9));
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
