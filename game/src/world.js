// The rules of a day at Lantern Cove: casting, waiting, the bite,
// the fight on the line, the creel, the shop and the clock.
// Rendering lives elsewhere; this file only decides what happens.

import { VIEW, DAY, CAST, FIGHT, GEAR, spotAtX } from './config.js';
import { makeRandom, clamp } from './random.js';
import { rollCatch } from './species.js';
import { makeAmbientShoals, updateAmbientShoals, nextFightMood } from './fish.js';
import { sfx } from './audio.js';

export function createWorld(seed) {
  const rng = makeRandom(seed);
  return {
    seed,
    rng,
    phase: 'title',
    returnPhase: 'aim',
    time: 0,
    hour: DAY.startHour,
    coins: 40,
    earned: 0,
    catches: [],
    gear: { rod: 0, bait: 0, line: 0 },
    aimAngle: -0.72,
    charge: 0,
    charging: false,
    lure: null,
    biteIn: 0,
    biteWindow: 0,
    nibbles: 0,
    pendingCatch: null,
    fight: null,
    lastCatch: null,
    message: null,
    particles: [],
    ripples: [],
    shoals: makeAmbientShoals(rng),
    stats: { casts: 0, bites: 0, lost: 0, snapped: 0 },
    legendaryCaught: false,
    won: false,
    frozen: false, // screenshot staging holds the world still
    birdTimer: 4,
  };
}

export function creelValue(state) {
  return state.catches.filter((c) => !c.sold).reduce((sum, c) => sum + c.value, 0);
}

export function dayProgress(state) {
  return clamp((state.hour - DAY.startHour) / (DAY.endHour - DAY.startHour), 0, 1);
}

export function rodTip(state) {
  const bend = state.phase === 'fight' && state.fight
    ? clamp(state.fight.tension / 100, 0, 1) * 0.5
    : state.charging ? state.charge * 0.28 : 0;
  const angle = state.aimAngle + bend;
  return {
    x: VIEW.anglerX + 26 + Math.cos(angle) * 118,
    y: VIEW.dockDeckY - 86 + Math.sin(angle) * 118,
    angle,
  };
}

function say(state, text, sub = '', seconds = 2.6) {
  state.message = { text, sub, until: state.time + seconds };
}

export function splashAt(state, x, big = false) {
  const drops = big ? 42 : 20;
  for (let i = 0; i < drops; i += 1) {
    state.particles.push({
      x: x + state.rng.range(-8, 8),
      y: VIEW.waterY,
      vx: state.rng.range(-70, 70),
      vy: state.rng.range(big ? -260 : -170, -50),
      life: state.rng.range(0.35, 0.8),
      age: 0,
      size: state.rng.range(1.6, big ? 4.4 : 3.2),
      kind: 'drop',
    });
  }
  state.ripples.push({ x, radius: 6, age: 0, life: big ? 1.7 : 1.2 });
}

function bubblesAt(state, x, y, count = 8) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + state.rng.range(-14, 14),
      y: y + state.rng.range(-6, 10),
      vx: state.rng.range(-8, 8),
      vy: state.rng.range(-46, -22),
      life: state.rng.range(0.7, 1.6),
      age: 0,
      size: state.rng.range(1.4, 3.6),
      kind: 'bubble',
    });
  }
}

export function startDay(state) {
  const fresh = createWorld(state.seed + state.stats.casts + 1);
  Object.assign(state, fresh, { phase: 'aim' });
  say(state, 'Dawn at Lantern Cove', `Earn ${DAY.goalCoins} coins by dusk — or land Old Lantern.`, 3.4);
}

export function beginCharge(state) {
  if (state.phase !== 'aim') return;
  state.charging = true;
  state.charge = 0;
}

export function releaseCast(state) {
  if (state.phase !== 'aim' || !state.charging) return;
  state.charging = false;
  const rod = GEAR.rod[state.gear.rod];
  const power = 258 + state.charge * 386 * (1 + rod.castBonus);
  const tip = rodTip(state);
  state.lure = {
    x: tip.x, y: tip.y,
    vx: Math.cos(state.aimAngle) * power,
    vy: Math.sin(state.aimAngle) * power,
    inWater: false, depth: 0, spotId: 'reeds',
  };
  state.phase = 'casting';
  state.stats.casts += 1;
  sfx.castWhoosh();
}

function lureLands(state) {
  const lure = state.lure;
  lure.inWater = true;
  lure.y = VIEW.waterY;
  lure.depth = 10;
  lure.spotId = spotAtX(lure.x).id;
  state.phase = 'waiting';
  state.nibbles = 0;
  scheduleBite(state);
  splashAt(state, lure.x);
  sfx.splash(false);
  say(state, spotAtX(lure.x).name, spotAtX(lure.x).depthHint, 1.8);
}

function scheduleBite(state) {
  const bait = GEAR.bait[state.gear.bait];
  state.biteIn = state.rng.range(2.2, 6.5) / bait.biteSpeed;
}

function triggerBite(state) {
  const bait = GEAR.bait[state.gear.bait];
  const caught = rollCatch(state.rng, state.lure.spotId, state.lure.depth, state.hour, bait.rarity);
  if (!caught) {
    // Nothing lives at this depth: a nibble, then the wait goes on.
    state.nibbles += 1;
    say(state, 'A nibble…', 'Nothing solid at this depth. Jig shallower or deeper.', 1.8);
    bubblesAt(state, state.lure.x, VIEW.waterY + state.lure.depth, 5);
    scheduleBite(state);
    return;
  }
  state.pendingCatch = caught;
  state.phase = 'bite';
  state.biteWindow = caught.species.legendary ? 0.85 : 1.15;
  state.stats.bites += 1;
  splashAt(state, state.lure.x, caught.weightKg > 2);
  bubblesAt(state, state.lure.x, VIEW.waterY + state.lure.depth, 14);
  sfx.bitePlip();
}

export function strike(state) {
  if (state.phase === 'waiting') {
    say(state, 'Too soon!', 'You yanked the lure away from a curious fish.', 1.6);
    state.lure.depth = Math.max(CAST.minDepth, state.lure.depth - 60);
    scheduleBite(state);
    return;
  }
  if (state.phase !== 'bite') return;
  const info = state.pendingCatch;
  const distance = Math.max(90, state.lure.x - (VIEW.anglerX + 64));
  state.fight = {
    info,
    distance,
    startDistance: distance,
    depth: state.lure.depth,
    tension: 34,
    stamina: info.species.stamina * (0.7 + info.weightKg * 0.22),
    staminaMax: info.species.stamina * (0.7 + info.weightKg * 0.22),
    mood: 'run',
    moodT: 1.1,
    snapT: 0,
    slackT: 0,
    reelClickT: 0,
    splashT: 0,
  };
  state.phase = 'fight';
  sfx.hookSet();
  say(state, `Hooked: ${info.species.name}!`, 'Hold to reel. Release when it runs.', 2.2);
}

function loseFish(state, reason) {
  state.stats.lost += 1;
  if (reason === 'snap') state.stats.snapped += 1;
  say(state,
    reason === 'snap' ? 'The line snapped!' : 'It slipped the hook…',
    reason === 'snap' ? 'Ease off at full tension — or buy stronger line.' : 'Keep some tension on, even while it runs.',
    2.8);
  if (reason === 'snap') sfx.lineSnap();
  state.fight = null;
  state.pendingCatch = null;
  state.lure = null;
  state.phase = 'aim';
}

function landFish(state) {
  const info = state.fight.info;
  const record = {
    speciesId: info.species.id,
    name: info.species.name,
    lengthCm: Math.round(info.lengthCm),
    weightKg: info.weightKg,
    value: info.value,
    trophy: info.trophy,
    legendary: Boolean(info.species.legendary),
    hour: state.hour,
    sold: false,
  };
  state.catches.push(record);
  state.lastCatch = record;
  if (record.legendary) state.legendaryCaught = true;
  splashAt(state, VIEW.anglerX + 96, true);
  sfx.splash(true);
  sfx.catchChime(record.legendary);
  state.fight = null;
  state.pendingCatch = null;
  state.lure = null;
  state.phase = 'caught';
}

export function dismissCatch(state) {
  if (state.phase !== 'caught') return;
  state.phase = 'aim';
  if (state.legendaryCaught) endDay(state);
}

export function sellCreel(state) {
  const value = creelValue(state);
  if (value <= 0) { sfx.denied(); return 0; }
  for (const c of state.catches) c.sold = true;
  state.coins += value;
  state.earned += value;
  sfx.coinClink();
  say(state, `Sold the creel for ${value} coins`, `Earned today: ${state.earned} / ${DAY.goalCoins}`, 2.4);
  return value;
}

export function buyGear(state, kind) {
  const tiers = GEAR[kind];
  const next = tiers[state.gear[kind] + 1];
  if (!next) { sfx.denied(); return false; }
  if (state.coins < next.price) {
    sfx.denied();
    say(state, 'Not enough coins', `${next.name} costs ${next.price}. Sell your catch first.`, 2.2);
    return false;
  }
  state.coins -= next.price;
  state.gear[kind] += 1;
  sfx.buyThunk();
  say(state, `Bought the ${next.name}`, next.blurb, 2.4);
  return true;
}

export function toggleShop(state) {
  if (state.phase === 'shop') {
    state.phase = state.returnPhase === 'shop' ? 'aim' : state.returnPhase;
  } else if (['aim', 'caught', 'waiting'].includes(state.phase)) {
    state.returnPhase = state.phase;
    state.phase = 'shop';
  }
}

function endDay(state) {
  state.phase = 'dayEnd';
  state.won = state.legendaryCaught || state.earned + creelValue(state) >= DAY.goalCoins;
}

function updateFight(state, dt, controls) {
  const fight = state.fight;
  const rod = GEAR.rod[state.gear.rod];
  const line = GEAR.line[state.gear.line];
  const strength = fight.info.species.fight * (0.75 + fight.info.weightKg * 0.16);

  fight.moodT -= dt;
  if (fight.moodT <= 0) {
    const next = nextFightMood(state.rng, fight);
    fight.mood = next.mood;
    fight.moodT = next.seconds;
    if (fight.mood === 'run') splashAt(state, fightFishX(state), fight.info.weightKg > 2);
  }

  const reeling = controls.reelHeld;
  if (reeling) {
    const gain = fight.mood === 'run' ? FIGHT.tensionRise * strength
      : fight.mood === 'thrash' ? FIGHT.tensionRise * 0.62 * strength
        : FIGHT.tensionRise * 0.3;
    fight.tension += gain * rod.tensionControl * dt;
    const pull = fight.mood === 'run' ? 0.22 : fight.mood === 'thrash' ? 0.55 : 1;
    fight.distance -= FIGHT.reelSpeed * pull * dt;
    fight.stamina -= dt * (fight.mood === 'tired' ? 0.22 : 0.13);
    fight.reelClickT -= dt;
    if (fight.reelClickT <= 0) { sfx.reelClick(); fight.reelClickT = 0.09; }
    if (fight.tension > 82) sfx.lineStrain();
  } else {
    fight.tension -= FIGHT.tensionFall * dt;
    if (fight.mood === 'run') {
      fight.distance += FIGHT.runSpeed * strength * dt;
      fight.stamina -= dt * 0.045; // running itself tires it, slowly
    } else if (fight.mood === 'cruise') {
      fight.distance += 14 * dt;
    }
  }
  if (fight.mood === 'thrash') {
    fight.tension += Math.sin(state.time * 22) * 26 * dt;
    fight.splashT -= dt;
    if (fight.splashT <= 0 && fight.depth < 150) {
      splashAt(state, fightFishX(state), false);
      fight.splashT = 0.34;
    }
  }
  fight.tension = clamp(fight.tension, 0, 100);
  fight.distance = clamp(fight.distance, 0, 760);
  fight.stamina = Math.max(0, fight.stamina);
  // A tiring fish rises toward the surface where you can see it.
  const riseTarget = 26 + (fight.stamina / fight.staminaMax) * fight.depth * 0.7;
  fight.depth += (riseTarget - fight.depth) * Math.min(1, dt * 0.7);

  const snapLimit = 100 / line.strength + (line.strength - 1) * 22;
  if (fight.tension >= Math.min(100, snapLimit)) {
    fight.snapT += dt;
    if (fight.snapT > FIGHT.snapGraceSeconds) { loseFish(state, 'snap'); return; }
  } else {
    fight.snapT = Math.max(0, fight.snapT - dt * 2);
  }
  if (fight.tension < 6 && fight.mood === 'run') {
    fight.slackT += dt;
    if (fight.slackT > FIGHT.slackGraceSeconds) { loseFish(state, 'slack'); return; }
  } else {
    fight.slackT = Math.max(0, fight.slackT - dt * 1.6);
  }
  if (fight.distance <= FIGHT.landDistance) landFish(state);
}

export function fightFishX(state) {
  return VIEW.anglerX + 64 + (state.fight ? state.fight.distance : 0);
}

export function updateWorld(state, dt, controls) {
  if (state.frozen) return;
  state.time += dt;

  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'drop' ? 620 : -14) * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life && p.y < VIEW.waterY + 6);
  for (const r of state.ripples) { r.age += dt; r.radius += 64 * dt; }
  state.ripples = state.ripples.filter((r) => r.age < r.life);

  const fishing = !['title', 'paused', 'dayEnd', 'shop'].includes(state.phase);
  if (fishing) {
    state.hour += dt * (DAY.endHour - DAY.startHour) / DAY.secondsPerDay;
    if (state.hour >= DAY.endHour) {
      state.hour = DAY.endHour;
      endDay(state);
      return;
    }
  }
  state.birdTimer -= dt;
  if (state.birdTimer <= 0) {
    if (state.hour < 10 || state.hour > 18) sfx.dawnBird();
    state.birdTimer = state.rng.range(5, 13);
  }

  updateAmbientShoals(state.shoals, dt, state.hour,
    state.lure && state.phase === 'waiting' ? state.lure : null);

  if (state.phase === 'aim' && state.charging) {
    state.charge = clamp(state.charge + dt / CAST.chargeSeconds, 0, 1);
  }

  if (state.phase === 'casting' && state.lure) {
    const lure = state.lure;
    lure.vy += CAST.gravity * dt;
    lure.x += lure.vx * dt;
    lure.y += lure.vy * dt;
    if (lure.y >= VIEW.waterY) {
      lure.x = clamp(lure.x, 214, VIEW.sceneWidth - 18);
      lureLands(state);
    }
  }

  if (state.phase === 'waiting' && state.lure) {
    const lure = state.lure;
    lure.depth += CAST.lureSinkSpeed * dt + controls.jig * CAST.lureJigSpeed * dt;
    lure.depth = clamp(lure.depth, CAST.minDepth, CAST.maxDepth);
    lure.y = VIEW.waterY + lure.depth;
    state.biteIn -= dt * (controls.jig !== 0 ? 1.25 : 1); // a jigged lure gets noticed
    if (state.biteIn <= 0) triggerBite(state);
  }

  if (state.phase === 'bite') {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      say(state, 'It spat the hook…', 'Strike the moment the water erupts.', 2.0);
      state.pendingCatch = null;
      state.phase = 'waiting';
      scheduleBite(state);
    }
  }

  if (state.phase === 'fight' && state.fight) updateFight(state, dt, controls);
}
