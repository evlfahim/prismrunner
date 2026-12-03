import type { BeamSegment, BestRun, Level, Prism, RunState } from '../engine'
import { waterSurfaceY } from '../engine'

export interface RenderFrame {
  level: Level
  segments: BeamSegment[]
  runState: RunState
  /** World x of the left edge of the viewport */
  cameraX: number
  /** Elapsed time in seconds (for animation) */
  time: number
  /** Best-run record to display in the HUD */
  best?: BestRun
}

const WORLD_SCALE = 1 // world units == CSS pixels at scale 1

/**
 * Canvas 2D renderer for PrismRunner. Purely presentational: it reads plain
 * engine data (level, beam segments, run state) and draws it. No engine
 * logic lives here.
 */
export class CanvasRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private width = 0
  private height = 0
  private dpr = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.resize()
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.width = Math.max(1, rect.width)
    this.height = Math.max(1, rect.height)
    this.canvas.width = Math.round(this.width * this.dpr)
    this.canvas.height = Math.round(this.height * this.dpr)
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
  }

  render(frame: RenderFrame): void {
    const { level, segments, runState, cameraX, time } = frame
    const ctx = this.ctx
    const w = this.width
    const h = this.height
    const horizonY = h * 0.62

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#0b1026')
    bg.addColorStop(0.6, '#141b3d')
    bg.addColorStop(1, '#1d2547')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    // Stars (deterministic pseudo-random from index)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 733) % 1000) / 1000 * w
      const sy = ((i * 389) % 1000) / 1000 * h * 0.5
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(time * 0.8 + i))
      ctx.globalAlpha = 0.25 * tw
      ctx.fillRect(sx, sy, 2, 2)
    }
    ctx.globalAlpha = 1

    // Ground
    ctx.fillStyle = '#232a4d'
    ctx.fillRect(0, horizonY, w, h - horizonY)
    ctx.fillStyle = '#2e3763'
    ctx.fillRect(0, horizonY, w, 3)

    const toScreenX = (wx: number) => (wx - cameraX) * WORLD_SCALE
    const toScreenY = (wy: number) => horizonY + wy * WORLD_SCALE

    // Prism shadows + bodies
    for (const prism of level.prisms) {
      const sx = toScreenX(prism.x)
      if (sx < -200 || sx > w + 200) continue
      this.drawPrism(prism, sx, toScreenY(prism.y), time)
    }

    // Targets
    for (const target of level.targets) {
      const sx = toScreenX(target.x)
      if (sx < -100 || sx > w + 100) continue
      this.drawTarget(target.x, target.y, target.radius, target.hit, sx, toScreenY(target.y), time)
    }

    // Beam
    if (segments.length > 0) {
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      // Glow pass
      ctx.strokeStyle = 'rgba(120, 220, 255, 0.25)'
      ctx.lineWidth = 14
      this.strokePolyline(segments, toScreenX, toScreenY)
      // Core pass
      ctx.strokeStyle = '#aef3ff'
      ctx.lineWidth = 4
      this.strokePolyline(segments, toScreenX, toScreenY)
      // Bright head
      const last = segments[segments.length - 1]
      const hx = toScreenX(last.to.x)
      const hy = toScreenY(last.to.y)
      const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, 18)
      grad.addColorStop(0, 'rgba(255,255,255,0.95)')
      grad.addColorStop(0.4, 'rgba(140,230,255,0.6)')
      grad.addColorStop(1, 'rgba(140,230,255,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(hx, hy, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    this.drawHud(runState, w, h, frame.best)
  }

  private strokePolyline(
    segments: BeamSegment[],
    toScreenX: (x: number) => number,
    toScreenY: (y: number) => number,
  ): void {
    const ctx = this.ctx
    ctx.beginPath()
    for (const seg of segments) {
      ctx.moveTo(toScreenX(seg.from.x), toScreenY(seg.from.y))
      ctx.lineTo(toScreenX(seg.to.x), toScreenY(seg.to.y))
    }
    ctx.stroke()
  }

  private drawPrism(prism: Prism, sx: number, sy: number, time: number): void {
    const ctx = this.ctx
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(prism.rotation)

    const hw = prism.w / 2
    const hh = prism.h / 2

    // Glass body
    ctx.fillStyle = 'rgba(160, 200, 255, 0.12)'
    ctx.strokeStyle = 'rgba(190, 225, 255, 0.85)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.rect(-hw, -hh, prism.w, prism.h)
    ctx.fill()
    ctx.stroke()

    // Water fill (local space, clipped to rect)
    if (prism.waterLevel > 0) {
      const surfaceY = waterSurfaceY(prism)
      ctx.save()
      ctx.beginPath()
      ctx.rect(-hw, -hh, prism.w, prism.h)
      ctx.clip()
      const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, hh)
      waterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)')
      waterGrad.addColorStop(1, 'rgba(14, 116, 233, 0.75)')
      ctx.fillStyle = waterGrad
      // Wavy surface
      ctx.beginPath()
      ctx.moveTo(-hw, hh)
      ctx.lineTo(-hw, surfaceY)
      const waves = 6
      for (let i = 0; i <= waves; i++) {
        const wx = -hw + (i / waves) * prism.w
        const wy = surfaceY + Math.sin(time * 2.2 + i * 1.7 + prism.x * 0.01) * 2.5
        ctx.lineTo(wx, wy)
      }
      ctx.lineTo(hw, hh)
      ctx.closePath()
      ctx.fill()
      // Surface highlight
      ctx.strokeStyle = 'rgba(190, 242, 255, 0.9)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (let i = 0; i <= waves; i++) {
        const wx = -hw + (i / waves) * prism.w
        const wy = surfaceY + Math.sin(time * 2.2 + i * 1.7 + prism.x * 0.01) * 2.5
        if (i === 0) ctx.moveTo(wx, wy)
        else ctx.lineTo(wx, wy)
      }
      ctx.stroke()
      ctx.restore()
    }

    // Corner glint
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.moveTo(-hw + 6, -hh + 6)
    ctx.lineTo(-hw + 22, -hh + 6)
    ctx.lineTo(-hw + 6, -hh + 22)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  private drawTarget(
    _wx: number,
    _wy: number,
    radius: number,
    hit: boolean,
    sx: number,
    sy: number,
    time: number,
  ): void {
    const ctx = this.ctx
    const pulse = 1 + Math.sin(time * 3 + sx * 0.02) * 0.08
    const r = radius * pulse

    ctx.save()
    if (hit) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.9)'
      ctx.strokeStyle = 'rgba(187, 247, 208, 0.9)'
    } else {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)'
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)'
    }
    // Halo
    const halo = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 2.2)
    halo.addColorStop(0, hit ? 'rgba(74,222,128,0.45)' : 'rgba(251,191,36,0.45)')
    halo.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(sx, sy, r * 2.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = hit ? 'rgba(74,222,128,0.9)' : 'rgba(251,191,36,0.85)'
    ctx.strokeStyle = hit ? 'rgba(187,247,208,0.9)' : 'rgba(253,230,138,0.9)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(sx, sy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Inner core
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.beginPath()
    ctx.arc(sx, sy, r * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawHud(runState: RunState, w: number, _h: number, best?: BestRun): void {
    const ctx = this.ctx
    ctx.save()

    // Top bar
    ctx.fillStyle = 'rgba(8, 12, 30, 0.72)'
    ctx.fillRect(0, 0, w, 56)
    ctx.strokeStyle = 'rgba(120, 160, 255, 0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 56)
    ctx.lineTo(w, 56)
    ctx.stroke()

    ctx.textBaseline = 'middle'
    ctx.font = '600 15px system-ui, sans-serif'
    ctx.fillStyle = '#8ea2d8'
    ctx.textAlign = 'left'
    ctx.fillText('SCORE', 20, 18)
    ctx.fillText('COMBO', 20, 40)
    ctx.fillText('DIST', 170, 18)
    ctx.fillText('TARGETS', 170, 40)

    ctx.font = '700 20px system-ui, sans-serif'
    ctx.fillStyle = '#e8f0ff'
    ctx.fillText(String(runState.score), 92, 18)
    ctx.fillStyle = runState.combo > 1 ? '#fbbf24' : '#e8f0ff'
    ctx.fillText(`x${runState.combo}`, 92, 40)
    ctx.fillStyle = '#e8f0ff'
    ctx.fillText(`${Math.floor(runState.distance)}m`, 250, 18)
    ctx.fillText(`${runState.targetsHit}/${runState.targetsTotal}`, 250, 40)

    if (best) {
      ctx.textAlign = 'left'
      ctx.font = '600 12px system-ui, sans-serif'
      ctx.fillStyle = '#8ea2d8'
      ctx.fillText(`BEST ${best.score}`, 340, 18)
      ctx.fillText(`BEST COMBO x${best.bestCombo}`, 340, 40)
    }

    // Status badge
    ctx.textAlign = 'right'
    ctx.font = '600 13px system-ui, sans-serif'
    const status =
      runState.status === 'over' ? 'RUN OVER' : runState.status === 'paused' ? 'PAUSED' : 'RUNNING'
    const color =
      runState.status === 'over' ? '#f87171' : runState.status === 'paused' ? '#fbbf24' : '#4ade80'
    ctx.fillStyle = color
    ctx.fillText(status, w - 20, 28)

    ctx.restore()
  }
}
