import type { BeamSegment, Prism, Vec2 } from './types'
import { effectiveIndex } from './waterPhysics'

/** Refractive index of air */
export const N_AIR = 1.0
/** Refractive index of water */
export const N_WATER = 1.33

/**
 * Snell's law: returns the refracted angle (radians, relative to the normal)
 * for an incident angle in [0, PI/2]. Returns null on total internal reflection.
 */
export function refractAngle(incidentAngle: number, n1: number, n2: number): number | null {
  const sinR = (n1 / n2) * Math.sin(incidentAngle)
  if (Math.abs(sinR) > 1) return null
  return Math.asin(sinR)
}

function rotate(v: Vec2, a: number): Vec2 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
}

function normalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y)
  return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len }
}

function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

/** Refract a unit direction d across a unit normal n (pointing toward the incident side). */
function refractVector(d: Vec2, n: Vec2, n1: number, n2: number): Vec2 {
  const cosI = -dot(d, n)
  const sinI = Math.sqrt(Math.max(0, 1 - cosI * cosI))
  const sinR = (n1 / n2) * sinI
  if (Math.abs(sinR) > 1) {
    // Total internal reflection
    return { x: d.x - 2 * dot(d, n) * n.x, y: d.y - 2 * dot(d, n) * n.y }
  }
  const cosR = Math.sqrt(Math.max(0, 1 - sinR * sinR))
  const eta = n1 / n2
  const t = {
    x: eta * d.x + (eta * cosI - cosR) * n.x,
    y: eta * d.y + (eta * cosI - cosR) * n.y,
  }
  return normalize(t)
}

interface RectHit {
  tEntry: number
  tExit: number
  faceEntry: number // 0 left, 1 right, 2 top, 3 bottom
  faceExit: number
}

/** Intersect a ray (local coords) with an axis-aligned rect centered at origin. */
function intersectRect(origin: Vec2, dir: Vec2, w: number, h: number): RectHit | null {
  const hw = w / 2
  const hh = h / 2
  let tMin = -Infinity
  let tMax = Infinity
  let faceEntry = -1
  let faceExit = -1

  // X slab
  if (Math.abs(dir.x) < 1e-12) {
    if (origin.x < -hw || origin.x > hw) return null
  } else {
    let t1 = (-hw - origin.x) / dir.x
    let t2 = (hw - origin.x) / dir.x
    let f1 = 0
    let f2 = 1
    if (t1 > t2) {
      const tmp = t1
      t1 = t2
      t2 = tmp
      const tf = f1
      f1 = f2
      f2 = tf
    }
    if (t1 > tMin) {
      tMin = t1
      faceEntry = f1
    }
    if (t2 < tMax) {
      tMax = t2
      faceExit = f2
    }
  }

  // Y slab
  if (Math.abs(dir.y) < 1e-12) {
    if (origin.y < -hh || origin.y > hh) return null
  } else {
    let t1 = (-hh - origin.y) / dir.y
    let t2 = (hh - origin.y) / dir.y
    let f1 = 2
    let f2 = 3
    if (t1 > t2) {
      const tmp = t1
      t1 = t2
      t2 = tmp
      const tf = f1
      f1 = f2
      f2 = tf
    }
    if (t1 > tMin) {
      tMin = t1
      faceEntry = f1
    }
    if (t2 < tMax) {
      tMax = t2
      faceExit = f2
    }
  }

  if (tMax <= Math.max(tMin, 0)) return null
  const tEntry = Math.max(tMin, 0)
  if (tMax <= 0) return null
  return { tEntry, tExit: tMax, faceEntry, faceExit }
}

const FACE_NORMALS: Vec2[] = [
  { x: -1, y: 0 }, // left
  { x: 1, y: 0 }, // right
  { x: 0, y: -1 }, // top
  { x: 0, y: 1 }, // bottom
]

function waterTopLocal(prism: Prism): number {
  return prism.h / 2 - prism.waterLevel * prism.h
}

/**
 * Trace a beam through a list of prisms. Returns the polyline segments.
 * The beam refracts at prism faces when the entry/exit point is inside the
 * water region of the prism; otherwise it passes straight through.
 */
export function traceBeam(
  origin: Vec2,
  dir: Vec2,
  prisms: Prism[],
  maxLength = 4000,
  maxHops = 64,
): BeamSegment[] {
  const segments: BeamSegment[] = []
  let point = { ...origin }
  let d = normalize(dir)
  let remaining = maxLength

  for (let hop = 0; hop < maxHops; hop++) {
    // Find nearest prism intersection ahead
    let best: { prism: Prism; hit: RectHit; t: number } | null = null
    for (const prism of prisms) {
      const localOrigin = rotate({ x: point.x - prism.x, y: point.y - prism.y }, -prism.rotation)
      const localDir = rotate(d, -prism.rotation)
      const hit = intersectRect(localOrigin, localDir, prism.w, prism.h)
      if (!hit) continue
      const t = hit.tEntry
      if (t <= 1e-9) continue
      if (!best || t < best.t) best = { prism, hit, t }
    }

    if (!best) {
      const end = { x: point.x + d.x * remaining, y: point.y + d.y * remaining }
      segments.push({ from: { ...point }, to: end })
      return segments
    }

    const { prism, hit, t } = best
    const entryWorld = { x: point.x + d.x * t, y: point.y + d.y * t }
    segments.push({ from: { ...point }, to: entryWorld })
    remaining -= t

    // Local-space entry/exit points
    const localEntry = rotate({ x: entryWorld.x - prism.x, y: entryWorld.y - prism.y }, -prism.rotation)
    const localDir = rotate(d, -prism.rotation)
    const waterTop = waterTopLocal(prism)
    const entryInWater = localEntry.y >= waterTop

    // Refract at entry
    let dLocal = localDir
    if (entryInWater && prism.waterLevel > 0) {
      const outward = FACE_NORMALS[hit.faceEntry]
      // Incident side is air (outside): normal points out of the prism toward the incoming ray
      const n = { x: outward.x, y: outward.y }
      dLocal = refractVector(dLocal, n, N_AIR, effectiveIndex(prism.waterLevel))
    }

    // Travel to exit using the (possibly refracted) local direction
    const exitHit = intersectRect(localEntry, dLocal, prism.w, prism.h)
    const exitLocal = exitHit
      ? { x: localEntry.x + dLocal.x * exitHit.tExit, y: localEntry.y + dLocal.y * exitHit.tExit }
      : { x: localEntry.x + dLocal.x * (hit.tExit - hit.tEntry), y: localEntry.y + dLocal.y * (hit.tExit - hit.tEntry) }
    const exitInWater = exitLocal.y >= waterTop
    const exitWorld = rotate(
      { x: exitLocal.x, y: exitLocal.y },
      prism.rotation,
    )
    const exitPoint = { x: exitWorld.x + prism.x, y: exitWorld.y + prism.y }
    segments.push({ from: entryWorld, to: exitPoint })

    // Refract at exit
    let dWorld = rotate(dLocal, prism.rotation)
    const exitFace = exitHit ? exitHit.faceExit : hit.faceExit
    if (exitInWater && prism.waterLevel > 0) {
      const outward = FACE_NORMALS[exitFace]
      const n = { x: -outward.x, y: -outward.y }
      const dLocalOut = refractVector(dLocal, n, effectiveIndex(prism.waterLevel), N_AIR)
      dWorld = rotate(dLocalOut, prism.rotation)
    }

    point = exitPoint
    d = normalize(dWorld)
    if (remaining <= 0) return segments
  }

  return segments
}
