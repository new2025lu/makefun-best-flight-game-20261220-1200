[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

[![rank](https://make.fun/badge/best-flight-game-20261220-1200/new2025lu/makefun-best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

[![reward](https://make.fun/badge/best-flight-game-20261220-1200/new2025lu/makefun-best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

# Ember Coast Rescue

Entry for the make.fun bounty **"Make the best flight game"** —
https://make.fun/bounty/best-flight-game-20261220-1200

- Prize pool: **$100 USDC** (Solana), top 50 paid — 1st $20, 2nd $11,
  3rd $7, 4th $5, 5th $3, 6th–14th $2 each, 15th–50th $1 each.
- Entries close: **2026-12-21 12:00 UTC (20:00 Beijing)**.

## The game

**Ember Coast Rescue** is an original flight game: a white-and-ember
rescue seaplane over a harbour island at golden hour — a town of lit
windows around the bay, a lighthouse sweeping its beam, wind turbines
on the ridge, sailboats, hot-air balloons, birds and a sun-glitter
sea. Chase view and a lit cockpit view (C), with altitude, speed and
heading on the HUD, a compass tape, a minimap and target markers.

Three sorties:

1. **Ember Rings** — thread 8 glowing sunset rings around the coast
   (dead centre pays extra), then land at the home strip.
2. **Life-Ring Rescue** — drop life rings to 5 boats in trouble
   (SPACE; low and slow drops land true), then land.
3. **Golden Patrol** — photograph 4 landmarks at last light in gusty
   air, then land.

Every sortie ends with a landing: the lit home strip, or a gentle
water landing beside the harbour — she is a seaplane, after all.

## Controls

- **← → / A D** bank · **↑ ↓ / W S** climb and dive
- **SHIFT / CTRL** throttle · mouse wheel works the throttle too
- **SPACE** drop a life ring · **C** camera · **P** pause · **M** mute
- **1 / 2 / 3** choose sortie · **R** restart · **T** title
- Drag the mouse to steer

Watch the stall warning, the fuel gauge and the hull — hard knocks
cost hull, and three of them end the sortie.

## Run it

Static files, no build step, no network requests. Open
`game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/
```

The hand-in program (Node 22) copies `game/` and `screenshots/` to
`/output` and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged with
`?shot=cover|rescue|cockpit|landing`.

## Layout

- `game/src/config.js` — palette, sorties, home strip
- `game/src/world.js` — island heightfield and every prop
- `game/src/flight.js` — flight model and sortie logic
- `game/src/render.js` — golden-hour painter's-algorithm renderer
- `game/src/aircraft.js` — the seaplane and the lit cockpit
- `game/src/hud.js` — HUD, title, pause and results screens
- `game/src/audio.js` — procedural engine, wind and chimes
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — screenshot staging
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. All art, names and sounds are original and procedural.
