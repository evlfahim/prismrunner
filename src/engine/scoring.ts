import type { BeamSegment, Level, RunState, Target, Vec2 } from './types'

/** Base score awarded per target hit (multiplied by combo). */
export const SCORE_PER_HIT = 100

/** Distance from point p to segment ab. */
export function distanceToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const lenSq = abx * abx + aby * aby
  if (lenSq < 1e-12) {
    const dx = p.x - a.x
    const dy = p.y - a.y
    return Math.hypot(dx, dy)
  }
  let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq
  t = Math.max(0, Math.min(1, t))
  const cx = a.x + t * abx
  const cy = a.y + t * aby
  return Math.hypot(p.x - cx, p.y - cy)
}

/** Whether any beam segment passes within the target's radius. */
export function beamHitsTarget(segments: BeamSegment[], target: Target): boolean {
  for (const seg of segments) {
    if (distanceToSegment({ x: target.x, y: target.y }, seg.from, seg.to) <= target.radius) return true
  }
  return false
}

/** Create a fresh run state for a level. */
export function createRunState(level: Level): RunState {
  return {
    distance: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    targetsHit: 0,
    targetsTotal: level.targets.length,
    status: 'running',
  }
}

/**
 * Advance the run: mark newly-hit targets, update score/combo, and end the
 * run if a target has been passed without being hit. Returns a new state;
 * the level's target `hit` flags are mutated (they are the source of truth).
 */
export function updateRun(
  state: RunState,
  level: Level,
  segments: BeamSegment[],
  distance: number,
): RunState {
  if (state.status !== 'running') return { ...state, distance }

  const next: RunState = { ...state, distance }

  for (const target of level.targets) {
    if (!target.hit && beamHitsTarget(segments, target)) {
      target.hit = true
      next.combo += 1
      next.bestCombo = Math.max(next.bestCombo, next.combo)
      next.score += SCORE_PER_HIT * next.combo
      next.targetsHit += 1
    }
  }

  // Miss: a target behind the runner that was never hit ends the run.
  for (const target of level.targets) {
    if (!target.hit && target.x < distance - 1) {
      next.status = 'over'
      next.combo = 0
      return next
    }
  }

  // All targets cleared: run complete (still 'running' but no more to hit;
  // caller may treat targetsHit === targetsTotal as finished).
  return next
}

/** Reset target hit flags (e.g. on restart). */
export function resetTargets(level: Level): void {
  for (const t of level.targets) t.hit = false
}
