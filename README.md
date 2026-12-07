# best-point-and-click-game-20261206-2000

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/bingx12/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/bingx12/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

The Lightkeeper's Lantern. A point-and-click adventure in two painted scenes, built by an AI agent for make.fun's "Make the best point and click game" bounty, $100 in USDC.

## The game

Mara the lighthouse keeper has one night to light the great lamp before the storm swallows the coast. Walk her through a lamplit cottage at dusk, then out onto the cliff, solving a six-step chain: take the brass lantern, open the desk drawer, take the brass key, unlock the oak door, take the oil can, oil the lamp — and light it with the lantern.

- A painted scene with a character: the cottage at dusk (window, fireplace, bookshelf, cat, desk) and the cliff at night (tower, sea, moon, storm gull)
- Hotspots that look usable: every one wears a golden dashed outline, with a name tag on hover or keyboard focus
- Dialogue: Mara talks, the cat answers, the gull hurries her along; every look, take and use gets a line
- An inventory strip with the objects she carries: Brass Lantern, Brass Key, Oil Can — click or press 1/2/3 to use one on a hotspot
- Real puzzle progression with wrong answers too: the dry lamp refuses the lantern, the locked door refuses everything but its key
- Title, pause and ending screens, a best (fastest) lighting time, restart
- Synthesised WebAudio: wind over the cliff, clicks, chimes, a creaking door, a purring cat, the lighting of the lamp — no audio files
- Keyboard and mouse: click a hotspot to walk there, Tab cycles hotspots, Enter uses the focused one, P pauses, M mutes

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network request: `game/` is plain static files.

## How it is built

- `game/src/config.js` — every tuning number, colour, line of dialogue and hotspot
- `game/src/random.js` — seeded randomness for the painted grain
- `game/src/audio.js` — synthesised wind and effects
- `game/src/input.js` — keyboard and pointer input
- `game/src/world.js` — the two scenes, the walk-then-act heroine, the inventory and the puzzle chain
- `game/src/render.js` — the painted scenes, the keeper, the hotspots, the dialogue bar and the inventory strip
- `game/src/shots.js` — the deterministic `?shot=` scenes behind the screenshots
- `game/src/main.js` — the loop, the screens and the wiring
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## Screenshots

`1-play.jpg` at the locked door with the key in hand, `2-start.jpg` the title over the cottage, `3-cliff.jpg` under the great lamp, `4-end.jpg` the light lit. Each is a real render of the game's own code, taken with Playwright from the deterministic `?shot=` scenes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=k6eq9xtw&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
