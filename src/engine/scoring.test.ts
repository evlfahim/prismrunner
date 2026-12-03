import { describe, it, expect } from 'vitest'
import { distanceToSegment, beamHitsTarget, createRunState, updateRun, resetTargets, SCORE_PER_HIT } from './scoring'
import type { Level, Target } from './types'

function target(x: number, y: number, radius = 10): Target {
  return { x, y, radius, hit: false }
}

function level(targets: Target[]): Level {
  return { seed: 1, prisms: [], targets, length: 1000 }
}

describe('distanceToSegment', () => {
  it('returns perpendicular distance', () => {
    expect(distanceToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })
  it('clamps to endpoints', () => {
    expect(distanceToSegment({ x: -3, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })
})

describe('beamHitsTarget', () => {
  it('hits when segment passes through radius', () => {
    const segs = [{ from: { x: 0, y: 0 }, to: { x: 100, y: 0 } }]
    expect(beamHitsTarget(segs, target(50, 5, 10))).toBe(true)
  })
  it('misses when segment is far', () => {
    const segs = [{ from: { x: 0, y: 0 }, to: { x: 100, y: 0 } }]
    expect(beamHitsTarget(segs, target(50, 50, 10))).toBe(false)
  })
})

describe('updateRun', () => {
  it('awards score with combo multiplier', () => {
    const lvl = level([target(100, 0), target(200, 0)])
    let state = createRunState(lvl)
    const segs = [{ from: { x: 0, y: 0 }, to: { x: 300, y: 0 } }]
    state = updateRun(state, lvl, segs, 0)
    expect(state.targetsHit).toBe(2)
    expect(state.score).toBe(SCORE_PER_HIT * 1 + SCORE_PER_HIT * 2)
    expect(state.combo).toBe(2)
    expect(state.bestCombo).toBe(2)
  })

  it('ends run when an unhit target is passed', () => {
    const lvl = level([target(50, 100)])
    let state = createRunState(lvl)
    state = updateRun(state, lvl, [{ from: { x: 0, y: 0 }, to: { x: 10, y: 0 } }], 100)
    expect(state.status).toBe('over')
  })

  it('does not double-count hits', () => {
    const lvl = level([target(100, 0)])
    let state = createRunState(lvl)
    const segs = [{ from: { x: 0, y: 0 }, to: { x: 300, y: 0 } }]
    state = updateRun(state, lvl, segs, 0)
    state = updateRun(state, lvl, segs, 0)
    expect(state.targetsHit).toBe(1)
    expect(state.score).toBe(SCORE_PER_HIT)
  })

  it('resetTargets clears hit flags', () => {
    const lvl = level([target(100, 0)])
    const state = createRunState(lvl)
    updateRun(state, lvl, [{ from: { x: 0, y: 0 }, to: { x: 300, y: 0 } }], 0)
    expect(lvl.targets[0].hit).toBe(true)
    resetTargets(lvl)
    expect(lvl.targets[0].hit).toBe(false)
  })
})
