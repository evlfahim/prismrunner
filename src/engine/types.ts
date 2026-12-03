/** Core engine types for PrismRunner. No DOM dependencies. */

export interface Vec2 { x: number; y: number }

export interface Prism {
  /** Center position in world units */
  x: number
  y: number
  /** Width/height of the prism body */
  w: number
  h: number
  /** 0..1 fraction of prism filled with water */
  waterLevel: number
  /** Prism orientation (radians); 0 = upright triangle */
  rotation: number
}

export interface Target {
  x: number
  y: number
  radius: number
  /** Whether the beam has hit this target */
  hit: boolean
}

export interface BeamSegment {
  from: Vec2
  to: Vec2
}

export interface Level {
  seed: number
  prisms: Prism[]
  targets: Target[]
  /** Distance of the level in world units */
  length: number
}

export interface RunState {
  distance: number
  score: number
  combo: number
  bestCombo: number
  targetsHit: number
  targetsTotal: number
  status: 'running' | 'over' | 'paused'
}

export interface GameConfig {
  /** Beam speed in world units per second at full water */
  beamSpeed: number
  /** Base beam speed in world units per second (no water) */
  baseBeamSpeed: number
  /** Gravity for the runner (world units / s^2) */
  gravity: number
  /** Jump velocity */
  jumpVelocity: number
}

export const DEFAULT_CONFIG: GameConfig = {
  beamSpeed: 420,
  baseBeamSpeed: 260,
  gravity: 2200,
  jumpVelocity: -820,
}
