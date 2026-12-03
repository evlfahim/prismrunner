import './style.css'
import {
  generateLevel,
  traceBeam,
  createRunState,
  updateRun,
  resetTargets,
  DEFAULT_CONFIG,
} from './engine'
import type { Level, RunState } from './engine'
import { CanvasRenderer } from './renderer/CanvasRenderer'

const app = document.querySelector<HTMLDivElement>('#app')
if (app) {
  app.innerHTML = `
    <canvas id="game"></canvas>
    <div id="hint">SPACE / ↑ jump &nbsp;•&nbsp; P pause &nbsp;•&nbsp; R restart</div>
  `
}

const canvas = document.querySelector<HTMLCanvasElement>('#game')
if (canvas) {
  const renderer = new CanvasRenderer(canvas)

  class Game {
    level: Level = generateLevel(7)
    runState: RunState = createRunState(this.level)
    distance = 0
    runnerY = 0
    runnerVy = 0
    jumping = false
    last = performance.now()
    overTimer: number | null = null

    reset(): void {
      resetTargets(this.level)
      this.runState = createRunState(this.level)
      this.distance = 0
      this.runnerY = 0
      this.runnerVy = 0
      this.jumping = false
      if (this.overTimer !== null) {
        clearTimeout(this.overTimer)
        this.overTimer = null
      }
    }

    jump(): void {
      if (this.runState.status !== 'running') return
      if (!this.jumping) {
        this.jumping = true
        this.runnerVy = DEFAULT_CONFIG.jumpVelocity
      }
    }

    togglePause(): void {
      if (this.runState.status === 'running') this.runState = { ...this.runState, status: 'paused' }
      else if (this.runState.status === 'paused') this.runState = { ...this.runState, status: 'running' }
    }

    restart(): void {
      this.reset()
    }

    frame(now: number): void {
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now

      if (this.runState.status === 'running') {
        this.distance += 140 * dt

        // Runner jump physics
        if (this.jumping) {
          this.runnerVy += DEFAULT_CONFIG.gravity * dt
          this.runnerY += this.runnerVy * dt
          if (this.runnerY >= 0) {
            this.runnerY = 0
            this.runnerVy = 0
            this.jumping = false
          }
        }

        const origin = { x: this.distance, y: this.runnerY }
        const dir = { x: 1, y: 0 }
        const segments = traceBeam(origin, dir, this.level.prisms, 4000)
        this.runState = updateRun(this.runState, this.level, segments, this.distance)
        if (this.runState.status === 'over') {
          this.overTimer = window.setTimeout(() => this.reset(), 1600)
        }
        renderer.render({
          level: this.level,
          segments,
          runState: this.runState,
          cameraX: this.distance - 80,
          time: now / 1000,
        })
      } else {
        const origin = { x: this.distance, y: this.runnerY }
        const dir = { x: 1, y: 0 }
        const segments = traceBeam(origin, dir, this.level.prisms, 4000)
        renderer.render({
          level: this.level,
          segments,
          runState: this.runState,
          cameraX: this.distance - 80,
          time: now / 1000,
        })
      }
      requestAnimationFrame((t) => this.frame(t))
    }
  }

  const game = new Game()

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      game.jump()
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      game.togglePause()
    } else if (e.code === 'KeyR') {
      game.restart()
    }
  })

  window.addEventListener('resize', () => renderer.resize())
  canvas.addEventListener('pointerdown', () => game.jump())

  requestAnimationFrame((t) => game.frame(t))
}
