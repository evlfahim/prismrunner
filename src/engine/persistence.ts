/** Best-run persistence. Storage-agnostic: pass any StorageLike (localStorage,
 *  in-memory, etc.). No DOM dependencies. */

export interface BestRun {
  score: number
  distance: number
  bestCombo: number
  targetsHit: number
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const BEST_RUN_KEY = 'prismrunner.bestRun.v1'

export function emptyBestRun(): BestRun {
  return { score: 0, distance: 0, bestCombo: 0, targetsHit: 0 }
}

/** Parse a stored best-run blob; returns null on any corruption. */
export function parseBestRun(raw: string | null): BestRun | null {
  if (!raw) return null
  try {
    const obj = JSON.parse(raw) as Partial<BestRun>
    if (typeof obj !== 'object' || obj === null) return null
    const score = Number(obj.score)
    const distance = Number(obj.distance)
    const bestCombo = Number(obj.bestCombo)
    const targetsHit = Number(obj.targetsHit)
    if (![score, distance, bestCombo, targetsHit].every((n) => Number.isFinite(n) && n >= 0)) return null
    return { score, distance, bestCombo, targetsHit }
  } catch {
    return null
  }
}

/** Merge a finished run into the best-run record (keeps the max of each field). */
export function mergeBestRun(best: BestRun, run: BestRun): BestRun {
  return {
    score: Math.max(best.score, run.score),
    distance: Math.max(best.distance, run.distance),
    bestCombo: Math.max(best.bestCombo, run.bestCombo),
    targetsHit: Math.max(best.targetsHit, run.targetsHit),
  }
}

export class BestRunStore {
  private storage: StorageLike | null
  private key: string

  constructor(storage: StorageLike | null, key: string = BEST_RUN_KEY) {
    this.storage = storage
    this.key = key
  }

  load(): BestRun {
    if (!this.storage) return emptyBestRun()
    try {
      return parseBestRun(this.storage.getItem(this.key)) ?? emptyBestRun()
    } catch {
      return emptyBestRun()
    }
  }

  save(best: BestRun): void {
    if (!this.storage) return
    try {
      this.storage.setItem(this.key, JSON.stringify(best))
    } catch {
      // storage full/unavailable — ignore
    }
  }

  /** Merge a finished run into the stored best and persist it. Returns the new best. */
  recordRun(run: BestRun): BestRun {
    const next = mergeBestRun(this.load(), run)
    this.save(next)
    return next
  }

  clear(): void {
    if (!this.storage) return
    try {
      this.storage.removeItem(this.key)
    } catch {
      // ignore
    }
  }
}
