# PrismRunner

A browser runner where your light beam bends through water-filled prisms to reach targets — refraction and water flow are the core mechanic, not decoration.

![PrismRunner desktop](docs/screenshots/desktop.png)
![PrismRunner mobile](docs/screenshots/mobile.png)

## Why PrismRunner

| Alternative | PrismRunner |
| --- | --- |
| Generic endless runners with no physics-driven twist | Refraction (Snell's law) and water level are the gameplay: the more water in a prism, the more the beam bends and slows |
| Runner demos that treat light/water as decoration | Water level inside each prism changes the effective index of refraction and the beam speed — it drives the run |
| PrismRunner-style prototypes with no engine/UI separation | Pure, DOM-free engine (`src/engine/`) with zero browser APIs; the renderer is a thin adapter |
| Cloudflare-style runner spikes with no local-first, testable core | Local-first, seeded, fully unit-tested core (Vitest) — no backend, no paid services |

## Features

- Canvas-based runner with a light beam that refracts through water-filled prisms
- Water level inside prisms affects refraction angle **and** beam speed
- Targets light up when the beam hits them; a miss ends the run
- Procedurally generated prism/target levels with seeded RNG (deterministic)
- Score, combo, and distance tracking with best-run persistence (`localStorage`)
- Pause, restart, and level-select controls
- Pure engine module (physics, levels, scoring) decoupled from rendering
- Unit tests for refraction, water-level physics, and scoring

## Install & run

```bash
npm install
npm run dev      # start the dev server (Vite)
```

Open the printed local URL in a browser.

```bash
npm test         # run the unit test suite (Vitest)
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

## How to play

- **Space / ↑ / W / click** — jump (the runner carries the light beam)
- **P / Escape** — pause / resume
- **R** — restart the current level
- **L** — back to level select
- **1–5** — pick a level from the menu

The beam travels from the runner. When it passes through a water-filled prism it refracts (Snell's law); the water level inside the prism changes the effective index of refraction and the beam speed. Targets light up when the beam hits them — a miss ends the run. Score, combo, distance and best-run (persisted in `localStorage`) are shown in the HUD.

## Project layout

```
src/
  engine/        Pure, DOM-free TypeScript core (no browser APIs)
    types.ts           Vec2, Prism, Target, BeamSegment, Level, RunState, GameConfig
    rng.ts             Seeded RNG (deterministic)
    refraction.ts      Snell's law + beam tracing
    waterPhysics.ts    Water level -> effective index / speed / bend
    beamTravel.ts      Water-dependent beam head travel along the polyline
    scoring.ts         Hit detection, combo scoring, run state
    levelGenerator.ts  Procedural seeded level generation
    persistence.ts     Best-run store (storage-agnostic)
  renderer/
    CanvasRenderer.ts  Canvas 2D renderer (beam, prisms, water, targets, HUD)
  main.ts              App wiring: game loop, input, menu/game-over overlays
  style.css
```

## Becoming a plugin

The engine is framework-agnostic — it imports nothing from the DOM. To wrap it as a plugin, a Node CLI, or another renderer, import from `src/engine` (or the package root once published) and supply your own renderer/input adapter:

```ts
import {
  generateLevel, traceBeam, createRunState, updateRun,
  resetTargets, BestRunStore, DEFAULT_CONFIG,
} from './src/engine'

const level = generateLevel(7)                 // deterministic, seeded
const run = createRunState(level)
const segments = traceBeam(
  /* origin */ { x: 0, y: 0 },
  /* dir */    { x: 1, y: 0 },
  level.prisms,
  /* maxLength */ 4000,
)
const result = updateRun(run, level, segments, /* distance */ 0)
```

- **Browser game** (this repo): `main.ts` + `CanvasRenderer`.
- **Vite plugin**: import the engine in a plugin's `config`/`configureServer` hook to validate or generate levels, or expose a virtual module that returns generated levels.
- **Node CLI runner**: import the engine, run a headless simulation (`traceBeam` + `updateRun` in a loop), print score/distance — no canvas needed.

`BestRunStore` takes any `StorageLike` (`{ getItem, setItem }`), so it works with `localStorage`, `sessionStorage`, or an in-memory shim in Node.

## Testing

`npm test` runs Vitest over `src/engine/*.test.ts` — refraction angles, water-level physics, scoring, seeded RNG determinism, level generation, beam travel, and persistence. Tests are pure and fast; no browser required.

## Tech

TypeScript + Vite + Canvas 2D, Vitest for tests. No backend, no paid services.
