import { describe, it, expect } from 'vitest'
import { generateLevel, generateLevels, DEFAULT_PRISM_COUNT } from './levelGenerator'

describe('generateLevel', () => {
  it('is deterministic for the same seed', () => {
    const a = generateLevel(42)
    const b = generateLevel(42)
    expect(a).toEqual(b)
  })

  it('differs across seeds', () => {
    const a = generateLevel(1)
    const b = generateLevel(2)
    expect(a.prisms[0].x).not.toBe(b.prisms[0].x)
  })

  it('produces the requested number of prisms and targets', () => {
    const lvl = generateLevel(7)
    expect(lvl.prisms).toHaveLength(DEFAULT_PRISM_COUNT)
    expect(lvl.targets).toHaveLength(DEFAULT_PRISM_COUNT)
  })

  it('keeps prisms within the level length', () => {
    const lvl = generateLevel(99, { length: 2000, prismCount: 5 })
    for (const p of lvl.prisms) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(2000)
    }
    expect(lvl.length).toBe(2000)
  })

  it('clamps water levels to 0..1', () => {
    for (let seed = 0; seed < 50; seed++) {
      const lvl = generateLevel(seed)
      for (const p of lvl.prisms) {
        expect(p.waterLevel).toBeGreaterThanOrEqual(0)
        expect(p.waterLevel).toBeLessThanOrEqual(1)
      }
    }
  })

  it('targets are placed ahead of their prism', () => {
    const lvl = generateLevel(1234)
    for (let i = 0; i < lvl.prisms.length; i++) {
      expect(lvl.targets[i].x).toBeGreaterThan(lvl.prisms[i].x)
    }
  })

  it('targets start un-hit', () => {
    const lvl = generateLevel(5)
    for (const t of lvl.targets) expect(t.hit).toBe(false)
  })
})

describe('generateLevels', () => {
  it('generates the requested count with distinct seeds', () => {
    const levels = generateLevels(4, 10)
    expect(levels).toHaveLength(4)
    const seeds = new Set(levels.map(l => l.seed))
    expect(seeds.size).toBe(4)
  })
})
