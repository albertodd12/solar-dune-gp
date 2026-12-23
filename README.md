# solar-dune-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/albertodd12/solar-dune-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/albertodd12/solar-dune-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Solar Dune GP** — an original pseudo-3D kart racer through a desert canyon at sunset. Eight distinct karts on a painted grid under the finish gantry, three laps, item crates that hand comeback gear to trailing racers (Sunburst boost, Cactus Shield, Oil Slick, and a homing Comet that spins its target exactly once), drift-to-charge boost with coloured sparks, boost pads, and a turquoise riverbed shortcut through a rock arch. Live lap counter, position, item slot, drift meter, speedometer and minimap; rival AI follows racing lines, brakes for the hairpin and fires its own items. Every pixel is painted in Canvas2D, every sound is a WebAudio synth — no assets, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome.

## How to play

Drive with WASD or arrow keys (or hold the mouse to steer). Hold SHIFT while steering to drift and charge the boost meter, release to fire it. Drive through a `?` crate to pick up an item, SPACE or click to use it. P pauses, R restarts, M mutes. Cross the checkered finish line first after 3 laps.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
