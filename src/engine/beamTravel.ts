import type { BeamSegment, GameConfig, Prism, Vec2 } from './types'
import { waterSpeed } from './waterPhysics'

/**
 * Beam travel timing. The beam is traced instantly (geometry), but its head
 * advances along the polyline at a water-dependent speed: faster through
 * water-filled prisms, slower in air.
 */

function pointInPrism(p: Vec2, prism: Prism): boolean {
  const dx = p.x - prism.x
  const dy = p.y - prism.y
  const c = Math.cos(-prism.rotation)
  const s = Math.sin(-prism.rotation)
  const lx = dx * c - dy * s
  const ly = dx * s + dy * c
  return Math.abs(lx) <= prism.w / 2 && Math.abs(ly) <= prism.h / 2
}

function segmentLength(seg: BeamSegment): number {
  return Math.hypot(seg.to.x - seg.from.x, seg.to.y - seg.from.y)
}

/** Speed of the beam along a segment (world units / s). */
export function segmentSpeed(seg: BeamSegment, prisms: Prism[], config: GameConfig): number {
  const mid = { x: (seg.from.x + seg.to.x) / 2, y: (seg.from.y + seg.to.y) / 2 }
  for (const prism of prisms) {
    if (pointInPrism(mid, prism)) return waterSpeed(prism.waterLevel, config)
  }
  return config.baseBeamSpeed
}

/** Total time for the beam head to traverse the polyline. */
export function beamTravelTime(segments: BeamSegment[], prisms: Prism[], config: GameConfig): number {
  let t = 0
  for (const seg of segments) {
    const len = segmentLength(seg)
    if (len < 1e-9) continue
    t += len / segmentSpeed(seg, prisms, config)
  }
  return t
}

/** Position of the beam head after `time` seconds of travel (clamped to polyline end). */
export function beamHeadAt(
  segments: BeamSegment[],
  prisms: Prism[],
  config: GameConfig,
  time: number,
): Vec2 {
  if (segments.length === 0) return { x: 0, y: 0 }
  let remaining = time
  for (const seg of segments) {
    const len = segmentLength(seg)
    if (len < 1e-9) continue
    const speed = segmentSpeed(seg, prisms, config)
    const segTime = len / speed
    if (remaining <= segTime) {
      const t = segTime === 0 ? 0 : remaining / segTime
      return { x: seg.from.x + (seg.to.x - seg.from.x) * t, y: seg.from.y + (seg.to.y - seg.from.y) * t }
    }
    remaining -= segTime
  }
  const last = segments[segments.length - 1]
  return { ...last.to }
}

/** Polyline clipped to the beam head at `time` seconds of travel. */
export function beamPolylineAt(
  segments: BeamSegment[],
  prisms: Prism[],
  config: GameConfig,
  time: number,
): BeamSegment[] {
  if (segments.length === 0 || time <= 0) return []
  const out: BeamSegment[] = []
  let remaining = time
  for (const seg of segments) {
    const len = segmentLength(seg)
    if (len < 1e-9) continue
    const speed = segmentSpeed(seg, prisms, config)
    const segTime = len / speed
    if (remaining >= segTime) {
      out.push({ from: { ...seg.from }, to: { ...seg.to } })
      remaining -= segTime
      continue
    }
    const t = segTime === 0 ? 0 : remaining / segTime
    out.push({
      from: { ...seg.from },
      to: { x: seg.from.x + (seg.to.x - seg.from.x) * t, y: seg.from.y + (seg.to.y - seg.from.y) * t },
    })
    return out
  }
  return out
}
