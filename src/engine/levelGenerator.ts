import type { Level, Prism, Target } from './types'
import { createRng, range } from './rng'

export interface LevelOptions {
  /** Total level length in world units */
  length?: number
  /** Number of prisms to place */
  prismCount?: number
}

export const DEFAULT_LEVEL_LENGTH = 3200
export const DEFAULT_PRISM_COUNT = 6

/**
 * Procedurally generate a level from a seed.
 * Deterministic: same seed + options always yields the same level.
 */
export function generateLevel(seed: number, opts: LevelOptions = {}): Level {
  const rng = createRng(seed)
  const length = opts.length ?? DEFAULT_LEVEL_LENGTH
  const prismCount = opts.prismCount ?? DEFAULT_PRISM_COUNT

  const prisms: Prism[] = []
  const targets: Target[] = []
  const spacing = length / (prismCount + 1)

  for (let i = 1; i <= prismCount; i++) {
    const x = spacing * i + range(rng, -40, 40)
    const y = range(rng, -140, 140)
    const w = range(rng, 70, 110)
    const h = range(rng, 70, 110)
    const waterLevel = range(rng, 0.15, 1.0)
    const rotation = range(rng, -0.3, 0.3)

    prisms.push({ x, y, w, h, waterLevel, rotation })

    targets.push({
      x: x + range(rng, 180, 260),
      y: y + range(rng, -90, 90),
      radius: range(rng, 14, 22),
      hit: false,
    })
  }

  return { seed, prisms, targets, length }
}

/** Generate a list of levels (e.g. for level select) with sequential seeds. */
export function generateLevels(count: number, baseSeed = 1): Level[] {
  const levels: Level[] = []
  for (let i = 0; i < count; i++) {
    levels.push(generateLevel(baseSeed + i * 1013))
  }
  return levels
}
