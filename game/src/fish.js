// Fish behaviour: the ambient shoals that drift through the cove all day,
// and the temper of a hooked fish — when it runs, thrashes or tires.

import { VIEW } from './config.js';
import { SPECIES } from './species.js';
import { clamp } from './random.js';

// A loose shoal for every spot so the water always looks alive,
// each fish cruising its species' depth band at its own pace.
export function makeAmbientShoals(rng) {
  const shoals = [];
  for (const species of SPECIES) {
    const count = species.legendary ? 1 : 2 + Math.floor(rng.next() * 3);
    for (let i = 0; i < count; i += 1) {
      shoals.push({
        species,
        x: rng.range(260, 920),
        depth: rng.range(species.depth[0], species.depth[1]),
        dir: rng.chance(0.5) ? 1 : -1,
        speed: rng.range(9, 26) * (species.legendary ? 0.55 : 1),
        phase: rng.range(0, Math.PI * 2),
        scale: rng.range(0.55, 0.95) * (species.legendary ? 1.5 : 1),
        wobble: rng.range(4, 14),
      });
    }
  }
  return shoals;
}

export function updateAmbientShoals(shoals, dt, hour, lure) {
  for (const fish of shoals) {
    const awake = hour >= fish.species.hours[0] - 1 && hour <= fish.species.hours[1] + 1;
    fish.visible = awake;
    if (!awake) continue;
    // A sinking lure draws curious fish in; a hooked fight scares them off.
    let targetSpeed = fish.speed;
    if (lure && lure.inWater) {
      const dx = lure.x - fish.x;
      const dy = lure.depth - fish.depth;
      const dist = Math.hypot(dx, dy);
      if (dist < 190 && fish.species.spot === lure.spotId) {
        fish.dir = dx >= 0 ? 1 : -1;
        targetSpeed = fish.speed * 2.1;
        fish.depth += clamp(dy, -22 * dt, 22 * dt);
      }
    }
    fish.x += fish.dir * targetSpeed * dt;
    fish.phase += dt * (2.2 + targetSpeed * 0.05);
    if (fish.x > VIEW.sceneWidth - 36) fish.dir = -1;
    if (fish.x < 232) fish.dir = 1;
    const [shallow, deep] = fish.species.depth;
    fish.depth = clamp(fish.depth, shallow - 16, deep + 16);
  }
}

// A hooked fish cycles through moods. Reading the mood is the game:
// reel while it cruises or tires, give line while it runs.
export function nextFightMood(rng, fight) {
  const staminaLeft = fight.stamina / fight.staminaMax;
  const roll = rng.next();
  if (staminaLeft < 0.22) return { mood: 'tired', seconds: rng.range(1.6, 2.6) };
  if (roll < 0.34 * staminaLeft + 0.08) return { mood: 'run', seconds: rng.range(0.9, 1.7) };
  if (roll < 0.58) return { mood: 'thrash', seconds: rng.range(0.7, 1.2) };
  return { mood: 'cruise', seconds: rng.range(1.0, 1.9) };
}

export const MOOD_LABELS = {
  run: 'IT RUNS — give line!',
  thrash: 'Thrashing — steady…',
  cruise: 'Cruising — reel it in!',
  tired: 'Tiring — now! Reel!',
};
