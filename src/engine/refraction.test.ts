import { describe, it, expect } from 'vitest'
import { refractAngle, traceBeam, N_AIR, N_WATER } from './refraction'
import type { Prism } from './types'

describe('refractAngle', () => {
  it('returns 0 for normal incidence', () => {
    expect(refractAngle(0, N_AIR, N_WATER)).toBeCloseTo(0, 10)
  })
  it('bends toward normal entering denser medium', () => {
    const a = Math.PI / 4
    const r = refractAngle(a, N_AIR, N_WATER)!
    expect(r).toBeLessThan(a)
    expect(r).toBeCloseTo(Math.asin(Math.sin(a) / 1.33), 10)
  })
  it('bends away from normal entering rarer medium', () => {
    const a = Math.PI / 4
    const r = refractAngle(a, N_WATER, N_AIR)!
    expect(r).toBeGreaterThan(a)
  })
  it('returns null on total internal reflection', () => {
    expect(refractAngle(Math.PI / 2 - 0.01, N_WATER, N_AIR)).toBeNull()
  })
})

describe('traceBeam', () => {
  const prism: Prism = { x: 100, y: 0, w: 40, h: 40, waterLevel: 1, rotation: 0 }

  it('passes straight through when no prisms', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0 }, [], 100)
    expect(segs).toHaveLength(1)
    expect(segs[0].to.x).toBeCloseTo(100)
  })

  it('refracts through a water-filled prism', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0.15 }, [prism], 500)
    expect(segs.length).toBeGreaterThanOrEqual(3)
    // exit direction should differ from entry direction
    const last = segs[segs.length - 1]
    const d = { x: last.to.x - last.from.x, y: last.to.y - last.from.y }
    expect(Math.abs(d.y / d.x)).toBeGreaterThan(0.01)
  })

  it('passes straight through an empty prism', () => {
    const empty = { ...prism, waterLevel: 0 }
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0.3 }, [empty], 500)
    const last = segs[segs.length - 1]
    const d = { x: last.to.x - last.from.x, y: last.to.y - last.from.y }
    expect(d.y / d.x).toBeCloseTo(0.3, 5)
  })

  it('exits with same angle as entry for parallel faces (air->water->air)', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0.4 }, [prism], 500)
    const last = segs[segs.length - 1]
    const d = { x: last.to.x - last.from.x, y: last.to.y - last.from.y }
    expect(d.y / d.x).toBeCloseTo(0.4, 5)
  })

  it('respects maxLength', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0 }, [], 50)
    expect(segs[0].to.x).toBeCloseTo(50)
  })
})

describe('traceBeam geometry', () => {
  const prism: Prism = { x: 100, y: 0, w: 40, h: 40, waterLevel: 1, rotation: 0 }

  it('exit point is ahead of entry point along beam direction', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0.15 }, [prism], 500)
    // find entry/exit segments (the two segments inside/around prism)
    const entry = segs[0].to
    const exit = segs[1].to
    expect(exit.x).toBeGreaterThan(entry.x)
  })

  it('segments do not zigzag (each segment advances along +x)', () => {
    const segs = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0.15 }, [prism], 500)
    for (const s of segs) {
      expect(s.to.x).toBeGreaterThan(s.from.x)
    }
  })

  it('beam exits the prism ahead of entry for angled entry', () => {
    const segs = traceBeam({ x: 0, y: -10 }, { x: 1, y: 0.2 }, [prism], 500)
    const entry = segs[0].to
    const exit = segs[1].to
    expect(exit.x).toBeGreaterThan(entry.x)
    expect(exit.x).toBeGreaterThan(100) // past prism center
  })
})
