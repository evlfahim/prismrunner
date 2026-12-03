import type { GameConfig, Prism } from './types'
import { N_AIR, N_WATER, refractAngle } from './refraction'

/**
 * Water-level physics inside prisms.
 *
 * The fill fraction of a prism controls two things:
 *  - the effective refractive index of the water region (partial fill = partial index)
 *  - the beam speed inside the prism (more water = faster light through the prism)
 */

/** Effective refractive index of the water region for a given fill fraction. */
export function effectiveIndex(waterLevel: number): number {
  const t = clamp01(waterLevel)
  return N_AIR + (N_WATER - N_AIR) * t
}

/** Beam speed inside a prism for a given fill fraction. */
export function waterSpeed(waterLevel: number, config: GameConfig): number {
  const t = clamp01(waterLevel)
  return config.baseBeamSpeed + (config.beamSpeed - config.baseBeamSpeed) * t
}

/** Refracted angle inside a prism, accounting for partial fill. */
export function waterBendAngle(incidentAngle: number, waterLevel: number): number | null {
  return refractAngle(incidentAngle, N_AIR, effectiveIndex(waterLevel))
}

/** Local-space y of the water surface inside a prism (local coords, origin at center). */
export function waterSurfaceY(prism: Prism): number {
  return prism.h / 2 - clamp01(prism.waterLevel) * prism.h
}

/** Whether a local-space point is inside the water region of the prism. */
export function isInWater(prism: Prism, localY: number): boolean {
  return clamp01(prism.waterLevel) > 0 && localY >= waterSurfaceY(prism)
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}
