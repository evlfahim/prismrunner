import { describe, it, expect } from 'vitest'
import { beamTravelTime, beamHeadAt, beamPolylineAt, segmentSpeed } from './beamTravel'
import { DEFAULT_CONFIG } from './types'
import type { BeamSegment, Prism } from './types'

const prism: Prism = { x: 100, y: 0, w: 60, h: 60, waterLevel: 1, rotation: 0 }

describe('segmentSpeed', () => {
  it('is base speed in air', () => {
    const seg: BeamSegment = { from: { x: 0, y: 0 }, to: { x: 50, y: 0 } }
    expect(segmentSpeed(seg, [prism], DEFAULT_CONFIG)).toBeCloseTo(DEFAULT_CONFIG.baseBeamSpeed)
  })
  it('is water speed inside a prism', () => {
    const seg: BeamSegment = { from: { x: 80, y: 0 }, to: { x: 120, y: 0 } }
    expect(segmentSpeed(seg, [prism], DEFAULT_CONFIG)).toBeCloseTo(DEFAULT_CONFIG.beamSpeed)
  })
})

describe('beamTravelTime / beamHeadAt / beamPolylineAt', () => {
  const segs: BeamSegment[] = [
    { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } }, // air, 100 units
    { from: { x: 100, y: 0 }, to: { x: 160, y: 0 } }, // inside prism (mid x=130), 60 units
  ]

  it('travel time sums segment times', () => {
    const t = beamTravelTime(segs, [prism], DEFAULT_CONFIG)
    expect(t).toBeCloseTo(100 / DEFAULT_CONFIG.baseBeamSpeed + 60 / DEFAULT_CONFIG.beamSpeed)
  })

  it('head advances at air speed before entering prism', () => {
    const t = 0.1
    const head = beamHeadAt(segs, [prism], DEFAULT_CONFIG, t)
    expect(head.x).toBeCloseTo(DEFAULT_CONFIG.baseBeamSpeed * t)
  })

  it('head moves faster inside the prism', () => {
    const t = 100 / DEFAULT_CONFIG.baseBeamSpeed + 0.05
    const head = beamHeadAt(segs, [prism], DEFAULT_CONFIG, t)
    expect(head.x).toBeCloseTo(100 + DEFAULT_CONFIG.beamSpeed * 0.05)
  })

  it('head clamps at polyline end', () => {
    const head = beamHeadAt(segs, [prism], DEFAULT_CONFIG, 999)
    expect(head.x).toBeCloseTo(160)
  })

  it('polyline grows with time and clips at head', () => {
    const t = 100 / DEFAULT_CONFIG.baseBeamSpeed + 0.05
    const poly = beamPolylineAt(segs, [prism], DEFAULT_CONFIG, t)
    expect(poly.length).toBe(2)
    expect(poly[0].to.x).toBeCloseTo(100)
    expect(poly[1].to.x).toBeCloseTo(100 + DEFAULT_CONFIG.beamSpeed * 0.05)
  })

  it('returns empty polyline at t=0', () => {
    expect(beamPolylineAt(segs, [prism], DEFAULT_CONFIG, 0)).toEqual([])
  })
})
