import type { GameConfig, Prism } from './types'
import { N_AIR, N_WATER } from './refraction'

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

/** Local-space y of the water surface inside a prism (local coords, origin at center). */
export function waterSurfaceY(prism: Prism): number {
  return prism.h / 2 - clamp01(prism.waterLevel) * prism.h
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}
