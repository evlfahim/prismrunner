import { describe, it, expect } from 'vitest'
import {
  BestRunStore,
  parseBestRun,
  mergeBestRun,
  emptyBestRun,
  BEST_RUN_KEY,
  type StorageLike,
} from './persistence'

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

describe('parseBestRun', () => {
  it('parses a valid blob', () => {
    expect(parseBestRun('{"score":10,"distance":20,"bestCombo":3,"targetsHit":2}')).toEqual({
      score: 10, distance: 20, bestCombo: 3, targetsHit: 2,
    })
  })
  it('rejects garbage', () => {
    expect(parseBestRun('not json')).toBeNull()
    expect(parseBestRun('{"score":"x"}')).toBeNull()
    expect(parseBestRun('null')).toBeNull()
    expect(parseBestRun(null)).toBeNull()
  })
})

describe('mergeBestRun', () => {
  it('keeps the max of each field', () => {
    const a = { score: 100, distance: 50, bestCombo: 2, targetsHit: 1 }
    const b = { score: 50, distance: 80, bestCombo: 5, targetsHit: 1 }
    expect(mergeBestRun(a, b)).toEqual({ score: 100, distance: 80, bestCombo: 5, targetsHit: 1 })
  })
})

describe('BestRunStore', () => {
  it('round-trips through storage', () => {
    const s = memStorage()
    const store = new BestRunStore(s)
    expect(store.load()).toEqual(emptyBestRun())
    store.save({ score: 5, distance: 6, bestCombo: 1, targetsHit: 1 })
    expect(store.load().score).toBe(5)
  })

  it('recordRun merges and persists', () => {
    const s = memStorage()
    const store = new BestRunStore(s)
    store.recordRun({ score: 100, distance: 200, bestCombo: 3, targetsHit: 2 })
    const next = store.recordRun({ score: 50, distance: 300, bestCombo: 2, targetsHit: 1 })
    expect(next).toEqual({ score: 100, distance: 300, bestCombo: 3, targetsHit: 2 })
    expect(store.load()).toEqual(next)
  })

  it('handles missing storage gracefully', () => {
    const store = new BestRunStore(null)
    expect(store.load()).toEqual(emptyBestRun())
    expect(() => store.recordRun({ score: 1, distance: 1, bestCombo: 1, targetsHit: 1 })).not.toThrow()
  })

  it('clear removes the key', () => {
    const s = memStorage()
    const store = new BestRunStore(s)
    store.save({ score: 1, distance: 1, bestCombo: 1, targetsHit: 1 })
    store.clear()
    expect(s.data.has(BEST_RUN_KEY)).toBe(false)
  })
})
