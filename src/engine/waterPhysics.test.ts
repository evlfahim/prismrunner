import { describe, it, expect } from 'vitest'
import { effectiveIndex, waterSpeed, waterBendAngle, waterSurfaceY, isInWater } from './waterPhysics'
import { N_AIR, N_WATER } from './refraction'
import { DEFAULT_CONFIG } from './types'
import type { Prism } from './types'

describe('effectiveIndex', () => {
  it('is air at 0 fill', () => expect(effectiveIndex(0)).toBeCloseTo(N_AIR))
  it('is water at full fill', () => expect(effectiveIndex(1)).toBeCloseTo(N_WATER))
  it('interpolates linearly', () => expect(effectiveIndex(0.5)).toBeCloseTo((N_AIR + N_WATER) / 2))
  it('clamps out of range', () => {
    expect(effectiveIndex(-1)).toBeCloseTo(N_AIR)
    expect(effectiveIndex(2)).toBeCloseTo(N_WATER)
  })
})

describe('waterSpeed', () => {
  it('is base speed at 0 fill', () => expect(waterSpeed(0, DEFAULT_CONFIG)).toBeCloseTo(DEFAULT_CONFIG.baseBeamSpeed))
  it('is full speed at 1 fill', () => expect(waterSpeed(1, DEFAULT_CONFIG)).toBeCloseTo(DEFAULT_CONFIG.beamSpeed))
  it('interpolates linearly', () => expect(waterSpeed(0.5, DEFAULT_CONFIG)).toBeCloseTo((DEFAULT_CONFIG.baseBeamSpeed + DEFAULT_CONFIG.beamSpeed) / 2))
})

describe('waterBendAngle', () => {
  it('bends less at low fill than at full fill', () => {
    const low = waterBendAngle(0.6, 0.2)!
    const full = waterBendAngle(0.6, 1)!
    expect(low).toBeLessThan(0.6) // bent toward normal
    expect(full).toBeLessThan(low)
  })
  it('bends more at full fill than at low fill', () => {
    const low = waterBendAngle(0.6, 0.2)!
    const full = waterBendAngle(0.6, 1)!
    expect(0.6 - full).toBeGreaterThan(0.6 - low)
  })
})

describe('waterSurfaceY / isInWater', () => {
  const prism: Prism = { x: 0, y: 0, w: 100, h: 100, waterLevel: 0.5, rotation: 0 }
  it('surface at mid-height for 0.5 fill', () => expect(waterSurfaceY(prism)).toBeCloseTo(0))
  it('surface at bottom for 0 fill', () => expect(waterSurfaceY({ ...prism, waterLevel: 0 })).toBeCloseTo(50))
  it('surface at top for full fill', () => expect(waterSurfaceY({ ...prism, waterLevel: 1 })).toBeCloseTo(-50))
  it('isInWater respects surface', () => {
    expect(isInWater(prism, 10)).toBe(true)
    expect(isInWater(prism, -10)).toBe(false)
    expect(isInWater({ ...prism, waterLevel: 0 }, 10)).toBe(false)
  })
})
