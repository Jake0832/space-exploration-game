# Starlight Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Jake0832/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Jake0832/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A 2D canvas space exploration game. You are the captain of a survey ship out of
Meridian Station, with six worlds to chart, a hold to fill, and six minutes on
the clock.

## How to play

- **Fly** with WASD or the arrow keys. Your ship has momentum — thrust, drift, and plan your burns.
- **Boost** with Shift (burns fuel faster).
- **Scan** a world by flying close and pressing **E**. A scan reveals what ore the world holds and banks survey credits.
- **Mine** by holding station beside a scanned world — ore flows into your hold automatically.
- **Dock** at Meridian Station (slow down inside the dashed ring) to refuel, repair, and sell your cargo.
- **Win** by charting all 6 sites and banking 150 credits before the 6-minute mission window closes.
- **Lose** if your hull is smashed by asteroids, your tank runs dry far from home, or the clock runs out.
- **Click** anywhere (or on a planet) to set a nav beacon and let the autopilot fly you there.

## The worlds

| World | What waits there |
| --- | --- |
| Vespera | Titanium in the dune seas |
| Thalassa | Water ice on an open ocean |
| Pyrrhos | Helium-3 bleeding from volcanic vents |
| Cinder Belt | Xenocrystals in a shattered moon |
| Nereid | Xenocrystals in frozen caves |
| The Hollow | Ancient relics in a dead station |

Far worlds pay better; near ones are safe. Every route is a fuel decision.

## Run it

Static files only — no build step, no network. Serve `game/` with any static
server, for example `node serve.ts`, then open http://localhost:8080.

## Screenshots

The `screenshots/` folder holds real frames of the game: the title screen, a
survey run in progress, and the completed contract.
