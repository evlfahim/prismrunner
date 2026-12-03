import './style.css'
import {
  generateLevels,
  traceBeam,
  createRunState,
  updateRun,
  resetTargets,
  DEFAULT_CONFIG,
  BestRunStore,
  beamPolylineAt,
  beamTravelTime,
} from './engine'
import type { BeamSegment, BestRun, Level, RunState } from './engine'
import { CanvasRenderer } from './renderer/CanvasRenderer'

const LEVEL_COUNT = 5

const app = document.querySelector<HTMLDivElement>('#app')
if (app) {
  app.innerHTML = `
    <canvas id="game"></canvas>
    <div id="overlay" class="overlay hidden"></div>
    <div id="hint">SPACE / ↑ jump &nbsp;•&nbsp; P pause &nbsp;•&nbsp; R restart &nbsp;•&nbsp; L levels</div>
  `
}

const canvas = document.querySelector<HTMLCanvasElement>('#game')
const overlay = document.querySelector<HTMLDivElement>('#overlay')

if (canvas && overlay) {
  const renderer = new CanvasRenderer(canvas)
  const levels = generateLevels(LEVEL_COUNT, 7)

  class Game {
    levelIndex = 0
    level: Level = levels[0]
    runState: RunState = createRunState(this.level)
    distance = 0
    beamTime = 0
    runnerY = 0
    runnerVy = 0
    jumping = false
    last = performance.now()
    overTimer: number | null = null
    recordedOver = false
    best: BestRun
    store: BestRunStore
    mode: 'menu' | 'playing' = 'menu'
    cachedSegments: BeamSegment[] = []

    constructor() {
      this.store = new BestRunStore(typeof localStorage !== 'undefined' ? localStorage : null)
      this.best = this.store.load()
    }

    selectLevel(i: number): void {
      this.levelIndex = ((i % LEVEL_COUNT) + LEVEL_COUNT) % LEVEL_COUNT
      this.level = levels[this.levelIndex]
      this.reset()
    }

    reset(): void {
      resetTargets(this.level)
      this.runState = createRunState(this.level)
      this.distance = 0
      this.beamTime = 0
      this.runnerY = 0
      this.runnerVy = 0
      this.jumping = false
      if (this.overTimer !== null) {
        clearTimeout(this.overTimer)
        this.overTimer = null
      }
      this.recordedOver = false
      this.cachedSegments = []
    }

    start(): void {
      this.mode = 'playing'
      this.reset()
      this.renderOverlay()
    }

    showMenu(): void {
      this.mode = 'menu'
      this.reset()
      this.renderOverlay()
    }

    jump(): void {
      if (this.mode === 'menu') { this.start(); return }
      if (this.runState.status !== 'running') return
      if (!this.jumping) {
        this.jumping = true
        this.runnerVy = DEFAULT_CONFIG.jumpVelocity
      }
    }

    togglePause(): void {
      if (this.mode !== 'playing') return
      if (this.runState.status === 'running') this.runState = { ...this.runState, status: 'paused' }
      else if (this.runState.status === 'paused') this.runState = { ...this.runState, status: 'running' }
      this.renderOverlay()
    }

    restart(): void {
      if (this.mode === 'menu') { this.start(); return }
      this.reset()
      this.renderOverlay()
    }

    renderOverlay(): void {
      if (this.mode === 'menu') {
        overlay!.classList.remove('hidden')
        overlay!.innerHTML = `
          <div class="panel">
            <h1>PrismRunner</h1>
            <p class="sub">Bend the light. Reach the targets.</p>
            <div class="levels">
              ${levels.map((lv, i) => `<button class="level-btn" data-i="${i}"><span class="lv-num">${i + 1}</span><span class="lv-meta">${lv.targets.length} targets</span></button>`).join('')}
            </div>
            <p class="hint-line">Press <b>Space</b> to start &nbsp;•&nbsp; <b>1–${LEVEL_COUNT}</b> pick level</p>
          </div>`
        overlay!.querySelectorAll<HTMLButtonElement>('.level-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.selectLevel(Number(btn.dataset.i))
            this.start()
          })
        })
        return
      }
      if (this.runState.status === 'over') {
        overlay!.classList.remove('hidden')
        overlay!.innerHTML = `
          <div class="panel">
            <h2>Run Over</h2>
            <div class="stats">
              <div><span>Score</span><b>${this.runState.score}</b></div>
              <div><span>Distance</span><b>${Math.round(this.runState.distance)}m</b></div>
              <div><span>Best combo</span><b>x${this.runState.bestCombo}</b></div>
              <div><span>Targets</span><b>${this.runState.targetsHit}/${this.runState.targetsTotal}</b></div>
            </div>
            <p class="hint-line"><b>R</b> restart &nbsp;•&nbsp; <b>L</b> level select</p>
          </div>`
        return
      }
      overlay!.classList.add('hidden')
      overlay!.innerHTML = ''
    }

    frame(now: number): void {
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now

      if (this.mode === 'playing' && this.runState.status === 'running') {
        this.distance += 140 * dt
        this.beamTime += dt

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
        const traced = traceBeam(origin, dir, this.level.prisms, 4000)
        const totalTime = beamTravelTime(traced, this.level.prisms, DEFAULT_CONFIG)
        if (this.beamTime >= totalTime) this.beamTime = 0
        const segments = beamPolylineAt(traced, this.level.prisms, DEFAULT_CONFIG, this.beamTime)
        this.runState = updateRun(this.runState, this.level, segments, this.distance)
        if (this.runState.status === 'over' && !this.recordedOver) {
          this.recordedOver = true
          this.best = this.store.recordRun({
            score: this.runState.score,
            distance: this.runState.distance,
            bestCombo: this.runState.bestCombo,
            targetsHit: this.runState.targetsHit,
          })
          this.renderOverlay()
        }
        this.cachedSegments = segments
        renderer.render({
          level: this.level,
          segments,
          runState: this.runState,
          cameraX: this.distance - 80,
          time: now / 1000,
          best: this.best,
        })
      } else {
        // Paused / menu / game-over: no per-frame updates, reuse cached beam
        let segments = this.cachedSegments
        if (segments.length === 0) {
          const origin = { x: this.distance, y: this.runnerY }
          const dir = { x: 1, y: 0 }
          const traced = traceBeam(origin, dir, this.level.prisms, 4000)
          segments = beamPolylineAt(traced, this.level.prisms, DEFAULT_CONFIG, this.beamTime)
          this.cachedSegments = segments
        }
        renderer.render({
          level: this.level,
          segments,
          runState: this.runState,
          cameraX: this.distance - 80,
          time: now / 1000,
          best: this.best,
        })
      }
      requestAnimationFrame((t) => this.frame(t))
    }
  }

  const game = new Game()
  game.renderOverlay()

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      game.jump()
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      game.togglePause()
    } else if (e.code === 'KeyR') {
      game.restart()
    } else if (e.code === 'KeyL') {
      if (game.mode === 'playing') game.showMenu()
      else game.start()
    } else if (/^Digit[1-5]$/.test(e.code)) {
      const i = Number(e.code.slice(5)) - 1
      if (game.mode === 'menu') {
        game.selectLevel(i)
        game.start()
      }
    }
  })

  window.addEventListener('resize', () => renderer.resize())
  canvas.addEventListener('pointerdown', () => game.jump())

  requestAnimationFrame((t) => game.frame(t))
}
