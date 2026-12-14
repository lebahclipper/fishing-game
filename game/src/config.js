// Lantern Cove — shared layout, timing and balance constants.
// One clear job: every number the rest of the game tunes against lives here.

export const VIEW = {
  width: 1280,
  height: 800,
  sceneWidth: 952,          // the lake itself; the right strip is the log/shop panel
  panelX: 952,
  panelWidth: 328,
  topBarHeight: 58,
  waterY: 332,              // surface line of the lake
  lakeBottomY: 786,
  dockDeckY: 320,
  anglerX: 148,
};

export const DAY = {
  startHour: 6,             // dawn
  endHour: 20,              // dusk; the day ends here
  secondsPerDay: 360,       // six real minutes from dawn to dusk
  goalCoins: 500,           // earn this (or land Old Lantern) to win the day
};

export const CAST = {
  minAngle: -1.15,          // radians from horizontal, up is negative
  maxAngle: -0.18,
  chargeSeconds: 1.15,      // hold this long for a full-power cast
  gravity: 640,
  lureSinkSpeed: 46,
  lureJigSpeed: 130,
  minDepth: 18,             // lure depth below the surface, px
  maxDepth: 408,
};

export const FIGHT = {
  landDistance: 46,         // reel the fish this close to the dock to land it
  reelSpeed: 118,           // px/s of line recovered while holding
  runSpeed: 96,             // px/s a running fish takes back
  tensionRise: 46,          // tension gained per second while reeling against a run
  tensionFall: 58,          // tension shed per second while you give line
  snapGraceSeconds: 0.65,   // time pinned at full tension before the line snaps
  slackGraceSeconds: 2.6,   // time at near-zero tension before the hook slips out
};

export const SPOTS = [
  { id: 'reeds', name: 'Reed Bank', fromX: 196, toX: 452, depthHint: 'shallow, busy at dawn' },
  { id: 'lilies', name: 'Lily Pads', fromX: 452, toX: 692, depthHint: 'mid-water, koi country' },
  { id: 'deep', name: 'Deep Hole', fromX: 692, toX: 940, depthHint: 'deep, slow, valuable' },
];

export function spotAtX(x) {
  for (const spot of SPOTS) {
    if (x >= spot.fromX && x < spot.toX) return spot;
  }
  return SPOTS[SPOTS.length - 1];
}

export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', price: 0, castBonus: 0, tensionControl: 1.0, blurb: 'Grandad’s bamboo. Honest.' },
    { name: 'Willow Rod', price: 120, castBonus: 0.16, tensionControl: 0.82, blurb: 'Longer casts, softer hands.' },
    { name: 'Lantern Rod', price: 320, castBonus: 0.32, tensionControl: 0.64, blurb: 'Reaches the deep hole with ease.' },
  ],
  bait: [
    { name: 'Bread Crumb', price: 0, rarity: 0, biteSpeed: 1.0, blurb: 'The small ones love it.' },
    { name: 'Cricket Tin', price: 90, rarity: 1, biteSpeed: 1.35, blurb: 'Livelier. Better fish notice.' },
    { name: 'Glow Grub', price: 260, rarity: 2, biteSpeed: 1.7, blurb: 'It glows. The deep ones stare.' },
  ],
  line: [
    { name: 'Cotton Line', price: 0, strength: 1.0, blurb: 'Snaps if you bully it.' },
    { name: 'Braided Line', price: 110, strength: 1.45, blurb: 'Forgives a heavy hand.' },
    { name: 'Silksteel Line', price: 300, strength: 2.0, blurb: 'Nearly unbreakable. Nearly.' },
  ],
};

export const PHASE_LABELS = {
  title: 'Lantern Cove',
  aim: 'Aim, hold to charge, release to cast',
  casting: 'Away it goes…',
  waiting: 'Jig with W / S — watch for the bite!',
  bite: 'BITE! Strike now — SPACE or click!',
  fight: 'Hold to reel, release when it runs!',
  caught: 'Landed!',
  shop: 'The Tackle Stall',
  paused: 'Paused',
  dayEnd: 'Dusk falls on Lantern Cove',
};
