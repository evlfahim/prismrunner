import { describe, it, expect } from 'vitest'
import { createRng, range, int, pick } from './rng'

describe('seeded RNG', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })

  it('differs across seeds', () => {
    const a = createRng(1)
    const b = createRng(2)
    const seqA = Array.from({ length: 10 }, () => a())
    const seqB = Array.from({ length: 10 }, () => b())
    expect(seqA).not.toEqual(seqB)
  })

  it('produces values in [0, 1)', () => {
    const rng = createRng(7)
    for (let i = 0; i < 1000; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('range/int/pick respect bounds', () => {
    const rng = createRng(99)
    for (let i = 0; i < 200; i++) {
      const r = range(rng, 5, 10)
      expect(r).toBeGreaterThanOrEqual(5)
      expect(r).toBeLessThan(10)
      const n = int(rng, 1, 6)
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(6)
      expect(Number.isInteger(n)).toBe(true)
      expect(['a', 'b', 'c']).toContain(pick(rng, ['a', 'b', 'c'] as const))
    }
  })
})
