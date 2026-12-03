# PrismRunner

> A browser runner where your light beam bends through water-filled prisms to reach targets, turning refraction and water flow into the core game mechanic instead of a generic obstacle runner.

Task: PrismRunner: browser runner where light bends through water-filled prisms to reach targets; better than generic runners by making light and water the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic endless runners with no physics-driven twist
- Runner demos that treat light/water as decoration rather than gameplay
- PrismRunner game prototypes with no separation between engine and UI
- Cloudflare-style runner spikes with no local-first, testable core

## Features
- Canvas-based runner with a light beam that refracts through water-filled prisms
- Water level inside prisms affects refraction angle and beam speed
- Targets light up when the beam hits them; miss = run ends
- Procedurally generated prism/target levels with seeded RNG
- Score, combo, and distance tracking with best-run persistence
- Pause, restart, and level-select controls
- Pure engine module (physics, levels, scoring) decoupled from rendering for plugin reuse
- Unit tests for refraction, water-level physics, and scoring

## Stack
TypeScript + Vite + Canvas 2D (plain web, no paid services), Vitest for tests, no backend required

## Becoming a plugin
Core logic lives in a framework-agnostic engine package (src/engine/) with zero DOM dependencies; wrap it as a browser game, a Vite plugin, or a Node CLI runner by importing the engine and supplying a renderer/input adapter

## Steps
- [x] 1. Scaffold Vite + TypeScript project with Vitest; add npm scripts for dev, test, build
- [x] 2. Write engine types and seeded RNG; unit test determinism
- [x] 3. Implement beam refraction through prisms (Snell's law); unit test angles
- [x] 4. Implement water-level physics inside prisms (level affects bend); unit test
- [x] 5. Implement target hit detection and run/score logic; unit test
- [x] 6. Implement procedural level generator with seeded RNG; unit test
- [x] 7. Build Canvas renderer for beam, prisms, water, targets, and HUD
- [x] 8. Wire input (jump/move/pause/restart) and game loop
- [x] 9. Add score, combo, distance, and best-run persistence
- [x] 10. Add level select and game-over/restart flow
- [x] 11. Add README with run instructions and plugin-wrapping guide
- [x] 12. Final check: run tests, build, and verify the game plays locally
- [x] 13. Fix traceBeam normal orientation and add segment-geometry assertions (exit ahead of entry, no zigzag).
- [x] 14. Correct the README engine-API example to the real traceBeam/updateRun signatures and verify it by importing the engine.
- [x] 15. Wire waterPhysics.waterSpeed into beam travel/game-loop timing or remove the unused water-speed promise.
- [x] 16. Remove dead code (unused water helpers, no-op forEach, unused drawTarget params) and stop per-frame updates after game over.
