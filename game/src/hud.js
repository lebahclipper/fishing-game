// Everything the player reads: the top bar with the day's clock and coins,
// the catch log and tackle stall in the side panel, the tension meter,
// and the title / catch / dusk cards. The interface stays out of the water.

import { VIEW, DAY, GEAR, PHASE_LABELS } from './config.js';
import { clamp } from './random.js';
import { creelValue, dayProgress } from './world.js';
import { speciesById } from './species.js';
import { drawFish, fishPixelLength } from './render-fish.js';
import { MOOD_LABELS } from './fish.js';

const INK = '#f4ecd9';
const INK_DIM = '#c9bfa5';
const PANEL_BG = '#22303c';
const CARD_BG = 'rgba(24, 36, 48, 0.94)';
const GOLD = '#f2b93e';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function text(ctx, str, x, y, { size = 18, color = INK, align = 'left', weight = 600, font = 'system-ui, sans-serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(18, 28, 40, 0.88)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.topBarHeight);
  text(ctx, 'LANTERN COVE', 18, 38, { size: 25, weight: 800, font: 'Georgia, serif', color: GOLD });

  // Sun-arc clock: dawn to dusk in one glance.
  const arcX = 300; const arcY = 46; const arcR = 30;
  ctx.strokeStyle = 'rgba(244, 236, 217, 0.4)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(arcX, arcY, arcR, Math.PI, 0); ctx.stroke();
  const t = dayProgress(state);
  const sx = arcX + Math.cos(Math.PI - t * Math.PI) * arcR;
  const sy = arcY - Math.sin(t * Math.PI) * arcR;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, clockLabel(state.hour), arcX + 44, 38, { size: 24, weight: 800 });
  text(ctx, state.hour < 9 ? 'dawn' : state.hour < 16 ? 'day' : state.hour < 18.5 ? 'golden hour' : 'dusk',
    arcX + 44, 54, { size: 13, color: INK_DIM });

  // Coins, catches and the day's goal.
  text(ctx, `● ${state.coins} coins`, 520, 38, { size: 23, weight: 800, color: '#ffd94d' });
  text(ctx, `🐟 ${state.catches.length} caught`, 688, 38, { size: 21, weight: 700 });
  const goalT = clamp((state.earned + creelValue(state)) / DAY.goalCoins, 0, 1);
  ctx.fillStyle = 'rgba(244,236,217,0.22)';
  panel(ctx, 520, 44, 330, 9, 5);
  ctx.fillStyle = goalT >= 1 ? '#7ed491' : GOLD;
  if (goalT > 0) panel(ctx, 520, 44, Math.max(12, 330 * goalT), 9, 5);
  text(ctx, `goal ${DAY.goalCoins}`, 924, 38, { size: 14, color: INK_DIM, align: 'right' });
}

// Clickable regions, shared by the drawing below and input.js.
export function layoutButtons(state) {
  const px = VIEW.panelX + 18;
  const pw = VIEW.panelWidth - 36;
  const buttons = [];
  if (state.phase === 'title') {
    buttons.push({ id: 'start', x: 296, y: 560, w: 360, h: 64, label: 'Start Fishing' });
  }
  if (state.phase === 'caught') {
    buttons.push({ id: 'dismiss', x: 326, y: 548, w: 300, h: 56, label: 'Keep Fishing' });
  }
  if (state.phase === 'dayEnd') {
    buttons.push({ id: 'restart', x: 316, y: 590, w: 320, h: 60, label: 'Fish Another Day' });
  }
  if (state.phase === 'shop') {
    let y = 196;
    for (const kind of ['rod', 'bait', 'line']) {
      buttons.push({ id: `buy-${kind}`, x: px, y, w: pw, h: 104, kind });
      y += 118;
    }
    buttons.push({ id: 'sell', x: px, y: y + 2, w: pw, h: 52, label: 'Sell the Creel' });
    buttons.push({ id: 'close-shop', x: px, y: y + 64, w: pw, h: 48, label: 'Back to the Dock (B)' });
  } else if (!['title', 'dayEnd'].includes(state.phase)) {
    buttons.push({ id: 'sell', x: px, y: 596, w: pw, h: 50, label: 'Sell the Creel (V)' });
    buttons.push({ id: 'shop', x: px, y: 656, w: pw, h: 50, label: 'Tackle Stall (B)' });
  }
  return buttons;
}

function drawButton(ctx, button, { fill = '#c4552e', label, sub, disabled = false } = {}) {
  ctx.fillStyle = disabled ? '#4a5560' : fill;
  panel(ctx, button.x, button.y, button.w, button.h, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(button.x, button.y, button.w, button.h, 12); ctx.stroke();
  text(ctx, label || button.label, button.x + button.w / 2, button.y + (sub ? 30 : button.h / 2 + 8),
    { size: 21, weight: 800, align: 'center', color: disabled ? INK_DIM : '#fff7e8' });
  if (sub) {
    text(ctx, sub, button.x + button.w / 2, button.y + 56,
      { size: 15, align: 'center', color: 'rgba(255,247,232,0.85)' });
  }
}

function drawSidePanel(ctx, state) {
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(VIEW.panelX, 0, VIEW.panelWidth, VIEW.height);
  ctx.fillStyle = '#2c3f4f';
  ctx.fillRect(VIEW.panelX, 0, 4, VIEW.height);
  const px = VIEW.panelX + 18;
  const pw = VIEW.panelWidth - 36;

  if (state.phase === 'shop') {
    text(ctx, 'The Tackle Stall', px, 52, { size: 30, weight: 800, font: 'Georgia, serif', color: GOLD });
    text(ctx, `● ${state.coins} coins in your pocket`, px, 84, { size: 19, color: '#ffd94d' });
    text(ctx, 'Better gear changes the cast, the bite', px, 112, { size: 15.5, color: INK_DIM });
    text(ctx, 'and how hard you may pull.', px, 134, { size: 15.5, color: INK_DIM });
    for (const button of layoutButtons(state)) {
      if (button.kind) {
        const tiers = GEAR[button.kind];
        const owned = tiers[state.gear[button.kind]];
        const next = tiers[state.gear[button.kind] + 1];
        const label = next ? `${next.name} — ${next.price} ●` : `${owned.name} (best)`;
        const sub = next ? next.blurb : owned.blurb;
        drawButton(ctx, button, {
          fill: '#31536b', label, sub, disabled: !next || state.coins < next.price,
        });
        text(ctx, `${button.kind.toUpperCase()} · now: ${owned.name}`, button.x + 14, button.y + 84,
          { size: 13.5, color: INK_DIM });
      } else if (button.id === 'sell') {
        drawButton(ctx, button, {
          fill: '#3e7a4a', label: `Sell the Creel (+${creelValue(state)} ●)`, disabled: creelValue(state) <= 0,
        });
      } else {
        drawButton(ctx, button, { fill: '#5a4632' });
      }
    }
    return;
  }

  text(ctx, 'Catch Log', px, 52, { size: 30, weight: 800, font: 'Georgia, serif', color: GOLD });
  text(ctx, `the day so far: ${state.earned + creelValue(state)} / ${DAY.goalCoins} coins`,
    px, 82, { size: 16.5, color: INK_DIM });
  ctx.strokeStyle = 'rgba(244,236,217,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px, 96); ctx.lineTo(px + pw, 96); ctx.stroke();

  const recent = state.catches.slice(-7).reverse();
  if (recent.length === 0) {
    text(ctx, 'Nothing yet. The cove is', px, 140, { size: 18, color: INK_DIM });
    text(ctx, 'full of opinions, though.', px, 166, { size: 18, color: INK_DIM });
    text(ctx, 'Reeds at dawn, lilies by day,', px, 212, { size: 16, color: INK_DIM });
    text(ctx, 'the deep hole at dusk…', px, 236, { size: 16, color: INK_DIM });
  }
  let y = 132;
  for (const c of recent) {
    const species = speciesById(c.speciesId);
    drawFish(ctx, species, px + 34, y - 8, 58, 1, state.time * 1.4, { alpha: c.sold ? 0.45 : 1 });
    text(ctx, `${c.legendary ? '★ ' : ''}${c.name}${c.trophy ? ' 🏆' : ''}`, px + 76, y - 12,
      { size: 18.5, weight: 800, color: c.legendary ? '#ffd94d' : INK });
    text(ctx, `${c.lengthCm} cm · ${c.weightKg.toFixed(2)} kg`, px + 76, y + 12,
      { size: 15.5, color: INK_DIM });
    text(ctx, c.sold ? 'sold' : `${c.value} ●`, px + pw, y - 4,
      { size: 18, weight: 800, align: 'right', color: c.sold ? INK_DIM : '#ffd94d' });
    y += 56;
  }

  const gearY = 528;
  text(ctx, 'Your Gear', px, gearY, { size: 20, weight: 800, font: 'Georgia, serif' });
  text(ctx, `Rod: ${GEAR.rod[state.gear.rod].name}`, px, gearY + 28, { size: 16.5, color: INK_DIM });
  text(ctx, `Bait: ${GEAR.bait[state.gear.bait].name}`, px, gearY + 50, { size: 16.5, color: INK_DIM });
  // (line tier shown with the buttons below)
  for (const button of layoutButtons(state)) {
    if (button.id === 'sell') {
      drawButton(ctx, button, {
        fill: '#3e7a4a', label: `Sell the Creel (+${creelValue(state)} ●)  [V]`,
        disabled: creelValue(state) <= 0,
      });
    } else if (button.id === 'shop') {
      drawButton(ctx, button, { fill: '#31536b', label: 'Tackle Stall  [B]' });
    }
  }
  text(ctx, `Line: ${GEAR.line[state.gear.line].name}`, px, 742, { size: 16.5, color: INK_DIM });
  text(ctx, 'P pause · M mute · R restart', px, 770, { size: 14.5, color: INK_DIM });
}

function drawTensionMeter(ctx, state) {
  if (state.phase !== 'fight' || !state.fight) return;
  const fight = state.fight;
  const x = 236; const y = 694; const w = 480; const h = 30;
  ctx.fillStyle = 'rgba(14, 24, 36, 0.88)';
  panel(ctx, x - 18, y - 58, w + 36, 104, 16);
  text(ctx, `${fight.info.species.name} — ${MOOD_LABELS[fight.mood]}`, x + w / 2, y - 26,
    { size: 22, weight: 800, align: 'center', color: fight.mood === 'run' ? '#ff9d7a' : '#bfe8c8' });
  // Zones: slack (hook slips), sweet spot, danger (line snaps).
  const zones = [[0, 0.08, '#5a7a96'], [0.08, 0.68, '#4da463'], [0.68, 0.88, '#e8b04b'], [0.88, 1, '#d94f30']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + from * w, y, (to - from) * w, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const mx = x + (fight.tension / 100) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y - 8); ctx.lineTo(mx - 9, y - 20); ctx.lineTo(mx + 9, y - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2.5, y - 4, 5, h + 8);
  text(ctx, 'LINE TENSION', x, y + h + 22, { size: 14, weight: 800, color: INK_DIM });
  text(ctx, `${Math.max(0, Math.round(fight.distance / 9))} m to the dock`, x + w, y + h + 22,
    { size: 15, weight: 700, align: 'right' });
  if (fight.snapT > 0.05) {
    text(ctx, '⚠ THE LINE IS ABOUT TO SNAP!', x + w / 2, y - 84,
      { size: 24, weight: 900, align: 'center', color: '#ff6b4a' });
  }
}

function drawPowerMeter(ctx, state) {
  if (state.phase !== 'aim') return;
  const x = 66; const y = 420; const w = 26; const h = 240;
  ctx.fillStyle = 'rgba(14, 24, 36, 0.8)';
  panel(ctx, x - 12, y - 44, w + 24, h + 84, 14);
  text(ctx, 'POWER', x + w / 2, y - 18, { size: 14, weight: 800, align: 'center', color: INK_DIM });
  ctx.fillStyle = 'rgba(244,236,217,0.2)';
  panel(ctx, x, y, w, h, 8);
  const fill = state.charging ? state.charge : 0;
  if (fill > 0) {
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#4da463');
    grad.addColorStop(0.7, '#e8b04b');
    grad.addColorStop(1, '#d94f30');
    ctx.fillStyle = grad;
    panel(ctx, x, y + h * (1 - fill), w, h * fill, 8);
  }
  text(ctx, state.charging ? 'release!' : 'hold', x + w / 2, y + h + 26,
    { size: 14.5, weight: 700, align: 'center' });
}

function drawHintAndMessage(ctx, state) {
  if (!['title', 'dayEnd', 'caught', 'fight', 'shop'].includes(state.phase)) {
    const label = PHASE_LABELS[state.phase] || '';
    ctx.font = '700 19px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 44;
    ctx.fillStyle = 'rgba(14, 24, 36, 0.82)';
    panel(ctx, (VIEW.sceneWidth - w) / 2, 748, w, 38, 19);
    text(ctx, label, VIEW.sceneWidth / 2, 773, { size: 19, weight: 700, align: 'center' });
  }
  if (state.message && state.time < state.message.until && state.phase !== 'title') {
    const { text: headline, sub } = state.message;
    ctx.font = '800 27px Georgia, serif';
    const w = Math.max(ctx.measureText(headline).width, sub ? sub.length * 9.4 : 0) + 56;
    ctx.fillStyle = 'rgba(14, 24, 36, 0.86)';
    panel(ctx, (VIEW.sceneWidth - w) / 2, 74, w, sub ? 78 : 54, 16);
    text(ctx, headline, VIEW.sceneWidth / 2, 110,
      { size: 27, weight: 800, align: 'center', font: 'Georgia, serif', color: GOLD });
    if (sub) text(ctx, sub, VIEW.sceneWidth / 2, 138, { size: 16.5, align: 'center', color: INK });
  }
}

function drawTitleCard(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 34, 0.42)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
  const cx = VIEW.sceneWidth / 2;
  text(ctx, 'Lantern Cove', cx, 196, { size: 88, weight: 900, align: 'center', font: 'Georgia, serif', color: '#fff3d6' });
  text(ctx, 'one lake · one day · one legendary koi', cx, 240,
    { size: 24, align: 'center', font: 'Georgia, serif', color: GOLD });
  ctx.fillStyle = CARD_BG;
  panel(ctx, 186, 272, 580, 262, 20);
  const lines = [
    ['🎯', `Earn ${DAY.goalCoins} coins by dusk — or land Old Lantern.`],
    ['🖱', 'Mouse aims · hold SPACE / click to charge · release to cast.'],
    ['🌊', 'Cast to the reeds, lilies or deep hole. Jig with W / S.'],
    ['❗', 'Strike the instant the water erupts.'],
    ['🎣', 'Hold to reel, release when it runs — mind the tension!'],
    ['🛒', 'Sell your creel, upgrade rod, bait and line. [B] shop'],
  ];
  let y = 322;
  for (const [icon, line] of lines) {
    text(ctx, icon, 218, y, { size: 21 });
    text(ctx, line, 258, y, { size: 18 });
    y += 38;
  }
  for (const button of layoutButtons(state)) {
    if (button.id === 'start') drawButton(ctx, button, { label: '▶  Start Fishing' });
  }
}

function drawCaughtCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(10, 20, 34, 0.45)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
  const cx = VIEW.sceneWidth / 2;
  ctx.fillStyle = CARD_BG;
  panel(ctx, 226, 150, 500, 470, 22);
  ctx.strokeStyle = c.legendary ? '#ffd94d' : 'rgba(244,236,217,0.35)';
  ctx.lineWidth = c.legendary ? 4 : 2;
  ctx.beginPath(); ctx.roundRect(226, 150, 500, 470, 22); ctx.stroke();
  text(ctx, c.legendary ? '★ OLD LANTERN! ★' : c.trophy ? '🏆 Trophy Catch!' : 'Caught!',
    cx, 212, { size: 40, weight: 900, align: 'center', font: 'Georgia, serif', color: GOLD });
  const species = speciesById(c.speciesId);
  const len = Math.min(330, fishPixelLength(c.lengthCm) * 1.5);
  drawFish(ctx, species, cx, 330, len, 1, state.time * 1.5, { glow: c.legendary });
  text(ctx, c.name, cx, 446, { size: 34, weight: 800, align: 'center', font: 'Georgia, serif' });
  text(ctx, `${c.lengthCm} cm · ${c.weightKg.toFixed(2)} kg · worth ${c.value} coins`,
    cx, 484, { size: 21, align: 'center', color: '#ffd94d' });
  text(ctx, species.note, cx, 518, { size: 17, align: 'center', color: INK_DIM, font: 'Georgia, serif' });
  for (const button of layoutButtons(state)) {
    if (button.id === 'dismiss') drawButton(ctx, button, { fill: '#3e7a4a' });
  }
}

function drawDayEndCard(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
  const cx = VIEW.sceneWidth / 2;
  ctx.fillStyle = CARD_BG;
  panel(ctx, 206, 128, 540, 540, 22);
  text(ctx, state.won ? '🌅 A Day to Remember' : '🌆 Dusk at Lantern Cove', cx, 196,
    { size: 40, weight: 900, align: 'center', font: 'Georgia, serif', color: GOLD });
  text(ctx, state.legendaryCaught
    ? 'You landed Old Lantern. The cove will talk about this for years.'
    : state.won
      ? `You earned your ${DAY.goalCoins} coins before the light went.`
      : `The lanterns are lit. The goal was ${DAY.goalCoins} — tomorrow, then.`,
  cx, 238, { size: 18.5, align: 'center', color: INK });
  const best = state.catches.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  const rows = [
    ['Fish caught', `${state.catches.length}`],
    ['Coins earned', `${state.earned + creelValue(state)} / ${DAY.goalCoins}`],
    ['Best catch', best ? `${best.name} · ${best.lengthCm} cm · ${best.value} ●` : '—'],
    ['Casts made', `${state.stats.casts}`],
    ['Fish lost', `${state.stats.lost} (${state.stats.snapped} snapped lines)`],
  ];
  let y = 306;
  for (const [label, value] of rows) {
    text(ctx, label, 266, y, { size: 20, color: INK_DIM });
    text(ctx, value, 686, y, { size: 20, weight: 800, align: 'right' });
    y += 46;
  }
  for (const button of layoutButtons(state)) {
    if (button.id === 'restart') drawButton(ctx, button, { label: '↻  Fish Another Day' });
  }
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawHintAndMessage(ctx, state);
  if (state.phase === 'title') drawTitleCard(ctx, state);
  if (state.phase === 'caught') drawCaughtCard(ctx, state);
  if (state.phase === 'dayEnd') drawDayEndCard(ctx, state);
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(10, 20, 34, 0.55)';
    ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
    text(ctx, 'Paused', VIEW.sceneWidth / 2, 380,
      { size: 56, weight: 900, align: 'center', font: 'Georgia, serif', color: GOLD });
    text(ctx, 'Press P to keep fishing', VIEW.sceneWidth / 2, 428,
      { size: 21, align: 'center' });
  }
}
