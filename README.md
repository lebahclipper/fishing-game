[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lebahclipper/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/lebahclipper/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Lantern Cove

One lake, one day, one legendary koi. A complete fishing game built for the
[make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200):
you fish from a lantern-lit dock from dawn to dusk, and the day is yours if
you earn **500 coins** selling your catch — or land **Old Lantern**, the giant
golden koi that only rises in the deep hole at dusk.

![A Lily Koi running hard at golden hour](screenshots/1-cover-fight.jpg)

## How to play

- **Aim** with the mouse (or ↑/↓). **Hold** SPACE or the mouse button to
  charge the cast, **release** to let it fly. Where it lands matters:
  the **Reed Bank** is shallow and busy at dawn, the **Lily Pads** hold koi
  and pike by day, and the **Deep Hole** is slow, deep and valuable.
- The lure sinks; **jig it with W/S** to the depth your target species
  lives at. Curious fish drift in — you can watch them decide.
- When the water erupts with a **!**, strike instantly (SPACE / click).
  Too early scares it; too late and it spits the hook.
- The fight is about reading the fish: **hold to reel** while it cruises or
  tires, **release and give line** while it runs. Pin the tension meter in
  the red and the line snaps; let it go slack during a run and the hook
  slips out.
- Every catch is counted in the **Catch Log** with its length, weight and
  worth. Sell the creel, then spend coins at the **Tackle Stall** [B]:
  better rods cast further and soften tension, better bait draws rarer
  fish, stronger line forgives a heavy hand.
- The sun crosses the sky and the light changes with it — dawn perch,
  midday koi, dusk eels and Old Lantern. Six real minutes, dawn to dusk.

Keys: SPACE/click cast · strike · reel — W/S jig — B shop — V sell —
1/2/3 buy in shop — P pause — M mute — R restart.
Add `?seed=123` to replay the same lake.

## Run it

Static files, no build step, no network. Either open `game/index.html`
through any static server, or:

```sh
node serve.ts            # http://localhost:8080
```

Hand-in for the bounty (copies `game/` + `screenshots/` to the output
directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/config.js` — layout, day length, cast/fight tuning, gear tiers
- `game/src/species.js` — the eight fish: spots, depths, hours, looks, value
- `game/src/fish.js` — ambient shoals and hooked-fish moods (run/thrash/tire)
- `game/src/world.js` — the rules: casting, the bite, the fight, shop, clock
- `game/src/render.js` — sky, water, dock and angler, the line under tension
- `game/src/render-fish.js` — drawing each species' pattern and fins
- `game/src/hud.js` — clock, coins, catch log, tackle stall, tension meter
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic `?shot=` staging for the screenshots
- `main.ts` / `serve.ts` — bounty hand-in and a tiny local server
- `screenshots/` — four real renders of the game (cover first)

MIT licensed. Original art, names and sounds; no external assets.
