// The fish of Lantern Cove. Each species has a home spot, a depth band,
// hours when it feeds, a look of its own, and a temperament on the line.

export const SPECIES = [
  {
    id: 'mist-minnow', name: 'Mist Minnow', spot: 'reeds',
    depth: [26, 110], hours: [6, 20], rarity: 0, weight: 30,
    lengthCm: [9, 16], valuePerKg: 22, fight: 0.25, stamina: 0.35,
    body: '#b8cdd4', belly: '#eef4f2', fin: '#8fb3bd', pattern: 'stripe', patternColor: '#6f97a6',
    note: 'Silver flash in the shallows.',
  },
  {
    id: 'ember-perch', name: 'Ember Perch', spot: 'reeds',
    depth: [60, 190], hours: [6, 12], rarity: 0, weight: 24,
    lengthCm: [18, 32], valuePerKg: 38, fight: 0.45, stamina: 0.5,
    body: '#e08a3c', belly: '#f6d9a8', fin: '#b85c22', pattern: 'bars', patternColor: '#7c3f16',
    note: 'Dawn hunter among the reeds.',
  },
  {
    id: 'lily-koi', name: 'Lily Koi', spot: 'lilies',
    depth: [70, 220], hours: [8, 19], rarity: 1, weight: 16,
    lengthCm: [30, 55], valuePerKg: 74, fight: 0.6, stamina: 0.7,
    body: '#f3ede0', belly: '#fffaf0', fin: '#e8b04b', pattern: 'patches', patternColor: '#d9542b',
    note: 'Painted by somebody patient.',
  },
  {
    id: 'glass-pike', name: 'Glass Pike', spot: 'lilies',
    depth: [120, 300], hours: [7, 11], rarity: 1, weight: 11,
    lengthCm: [45, 78], valuePerKg: 88, fight: 0.85, stamina: 0.65,
    body: '#7fae8e', belly: '#dcead2', fin: '#4d7a5c', pattern: 'spots', patternColor: '#e9f2d8',
    note: 'All teeth and bad temper.',
  },
  {
    id: 'dawn-carp', name: 'Dawn Carp', spot: 'lilies',
    depth: [150, 330], hours: [6, 9], rarity: 2, weight: 7,
    lengthCm: [50, 85], valuePerKg: 120, fight: 0.8, stamina: 1.0,
    body: '#d9a83e', belly: '#f7e3ac', fin: '#a8741f', pattern: 'scales', patternColor: '#b8862a',
    note: 'Only bites while the mist lasts.',
  },
  {
    id: 'mudwhisker', name: 'Mudwhisker', spot: 'deep',
    depth: [260, 405], hours: [10, 20], rarity: 1, weight: 13,
    lengthCm: [55, 95], valuePerKg: 96, fight: 0.95, stamina: 1.15,
    body: '#5d6470', belly: '#a8adb5', fin: '#3f454f', pattern: 'mottle', patternColor: '#454b56',
    note: 'Whiskers first, questions later.',
  },
  {
    id: 'velvet-eel', name: 'Velvet Eel', spot: 'deep',
    depth: [200, 380], hours: [17, 20], rarity: 2, weight: 8,
    lengthCm: [60, 105], valuePerKg: 150, fight: 1.05, stamina: 0.9,
    body: '#4a3f6b', belly: '#8d7fb8', fin: '#332a4d', pattern: 'glowline', patternColor: '#c9b8ff',
    note: 'Comes out when the lanterns light.',
  },
  {
    id: 'old-lantern', name: 'Old Lantern', spot: 'deep',
    depth: [300, 410], hours: [18, 20], rarity: 3, weight: 2.2,
    lengthCm: [105, 135], valuePerKg: 420, fight: 1.35, stamina: 1.6,
    body: '#f0b93e', belly: '#ffe9b0', fin: '#d9822b', pattern: 'patches', patternColor: '#fff3d6',
    note: 'The giant koi of the cove. Land it and the day is yours.',
    legendary: true,
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// How likely a species is to take a lure at this spot, depth and hour,
// given the bait tier the angler is fishing with. Zero means "not here".
export function biteWeight(species, spotId, depth, hour, baitRarity) {
  if (species.spot !== spotId) return 0;
  if (hour < species.hours[0] || hour > species.hours[1]) return 0;
  const [shallow, deep] = species.depth;
  if (depth < shallow - 40 || depth > deep + 40) return 0;
  const mid = (shallow + deep) / 2;
  const depthFit = Math.max(0.15, 1 - Math.abs(depth - mid) / 220);
  const rarityBoost = species.rarity <= baitRarity ? 1 + species.rarity * 0.9 : 0.12;
  return species.weight * depthFit * rarityBoost;
}

export function rollCatch(rng, spotId, depth, hour, baitRarity) {
  const table = [];
  for (const species of SPECIES) {
    const weight = biteWeight(species, spotId, depth, hour, baitRarity);
    if (weight > 0) table.push({ species, weight });
  }
  if (table.length === 0) {
    // A dead spot still holds the odd wanderer — rare, and usually small
    // fry of whatever lives here, so no cast is ever a total blank.
    for (const species of SPECIES) {
      if (species.spot === spotId && !species.legendary) {
        table.push({ species, weight: species.weight * 0.14 });
      }
    }
    if (table.length === 0) return null;
  }
  const { species } = rng.weighted(table);
  // Size skews small; a trophy is a story, not a routine.
  const sizeRoll = Math.pow(rng.next(), 1.6);
  const lengthCm = species.lengthCm[0] + sizeRoll * (species.lengthCm[1] - species.lengthCm[0]);
  const weightKg = Math.max(0.04, Math.pow(lengthCm / 48, 3) * 0.55);
  // Worth grows with length and rarity: a minnow is pocket change, a big
  // eel is a payday, Old Lantern alone can settle the day's goal.
  const value = Math.max(2, Math.round(
    (Math.pow(lengthCm, 1.7) / 22) * (species.valuePerKg / 85) * (0.85 + sizeRoll * 0.5),
  ));
  return { species, lengthCm, weightKg, value, trophy: sizeRoll > 0.86 };
}
