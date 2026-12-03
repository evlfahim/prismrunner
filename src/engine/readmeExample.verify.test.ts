import { describe, it, expect } from 'vitest'
import {
  generateLevel, traceBeam, createRunState, updateRun,
  resetTargets, BestRunStore, DEFAULT_CONFIG,
} from './index'

describe('README engine-API example', () => {
  it('runs as documented', () => {
    const level = generateLevel(7)
    const run = createRunState(level)
    const segments = traceBeam({ x: 0, y: 0 }, { x: 1, y: 0 }, level.prisms, 4000)
    expect(segments.length).toBeGreaterThan(0)
    const result = updateRun(run, level, segments, 0)
    expect(result.status).toBe('running')
    resetTargets(level)
    const store = new BestRunStore({ getItem: () => null, setItem: () => {}, removeItem: () => {} })
    expect(store.load().score).toBe(0)
    expect(DEFAULT_CONFIG.beamSpeed).toBeGreaterThan(0)
  })
})
