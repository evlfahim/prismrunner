# Changelog

## 0.1.0

Initial release.

- Canvas-based runner with a light beam that refracts through water-filled prisms (Snell's law)
- Water level inside prisms affects refraction angle and beam speed
- Targets light up on beam hit; a miss ends the run
- Procedurally generated prism/target levels with seeded RNG
- Score, combo, and distance tracking with best-run persistence
- Pause, restart, and level-select controls
- Pure DOM-free engine module (physics, levels, scoring) decoupled from rendering
- Unit tests for refraction, water-level physics, scoring, RNG determinism, level generation, beam travel, and persistence
