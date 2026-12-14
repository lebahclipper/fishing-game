// Deterministic screenshot staging: ?shot=cover|dawn|catch|dusk-shop
// freezes a real game state mid-moment so the maker's screenshots are
// honest renders of the game's own code, never mock-ups.

import { VIEW } from './config.js';
import { speciesById } from './species.js';
import { splashAt } from './world.js';

function logEntry(speciesId, lengthCm, weightKg, value, hour, sold = false) {
  const species = speciesById(speciesId);
  return {
    speciesId, name: species.name, lengthCm, weightKg, value,
    trophy: false, legendary: Boolean(species.legendary), hour, sold,
  };
}

function wakeShoals(state) {
  for (const fish of state.shoals) {
    fish.visible = state.hour >= fish.species.hours[0] - 1 && state.hour <= fish.species.hours[1] + 1;
  }
}

function stageCoverFight(state) {
  // Golden hour, a big Lily Koi on the line near the surface, running hard.
  state.hour = 18.35;
  state.phase = 'fight';
  state.coins = 214;
  state.earned = 74;
  state.gear = { rod: 1, bait: 1, line: 1 };
  state.catches = [
    logEntry('ember-perch', 28, 0.61, 24, 7.2, true),
    logEntry('mist-minnow', 14, 0.09, 6, 8.1, true),
    logEntry('glass-pike', 63, 2.41, 212, 10.4, true),
    logEntry('lily-koi', 44, 1.58, 118, 13.6),
    logEntry('mudwhisker', 71, 3.05, 294, 16.8),
  ];
  const koi = speciesById('lily-koi');
  state.fight = {
    info: { species: koi, lengthCm: 54, weightKg: 2.62, value: 196, trophy: true },
    distance: 392, startDistance: 560, depth: 52, tension: 74,
    stamina: 0.62, staminaMax: 1.28, mood: 'run', moodT: 1,
    snapT: 0, slackT: 0, reelClickT: 0, splashT: 0,
  };
  state.aimAngle = -0.62;
  splashAt(state, VIEW.anglerX + 64 + 392, true);
  splashAt(state, VIEW.anglerX + 64 + 330, false);
  state.message = null;
}

function stageDawnTitle(state) {
  state.hour = 6.45;
  state.phase = 'title';
  state.catches = [];
}

function stageCatchCard(state) {
  state.hour = 10.6;
  state.phase = 'caught';
  state.coins = 168;
  state.earned = 132;
  state.gear = { rod: 1, bait: 0, line: 0 };
  state.catches = [
    logEntry('ember-perch', 26, 0.52, 21, 7.4, true),
    logEntry('lily-koi', 39, 1.21, 92, 9.2),
    logEntry('glass-pike', 74, 3.38, 298, 10.6),
  ];
  state.catches[2].trophy = true;
  state.lastCatch = state.catches[2];
}

function stageDuskShop(state) {
  state.hour = 19.15;
  state.phase = 'shop';
  state.returnPhase = 'aim';
  state.coins = 386;
  state.earned = 512;
  state.gear = { rod: 1, bait: 1, line: 1 };
  state.catches = [
    logEntry('dawn-carp', 68, 3.9, 468, 7.8, true),
    logEntry('velvet-eel', 88, 2.74, 411, 18.6),
    logEntry('mudwhisker', 79, 3.6, 346, 17.9),
  ];
  state.aimAngle = -0.7;
}

const STAGES = {
  cover: stageCoverFight,
  dawn: stageDawnTitle,
  catch: stageCatchCard,
  'dusk-shop': stageDuskShop,
};

export function applyShotStage(state, shotName) {
  const stage = STAGES[shotName];
  if (!stage) return false;
  state.time = 12.34;
  stage(state);
  wakeShoals(state);
  state.frozen = true;
  return true;
}
