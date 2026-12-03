import './style.css'
import { generateLevel, traceBeam, createRunState, updateRun, resetTargets } from './engine'
import { CanvasRenderer } from './renderer/CanvasRenderer'

const app = document.querySelector<HTMLDivElement>('#app')
if (app) {
  app.innerHTML = `
    <canvas id="game"></canvas>
    <div id="hint">PrismRunner — light bends through water-filled prisms. (input wiring lands in step 8)</div>
  `
}

const canvas = document.querySelector<HTMLCanvasElement>('#game')
if (canvas) {
  const renderer = new CanvasRenderer(canvas)
  const level = generateLevel(7)
  let runState = createRunState(level)
  const origin = { x: 40, y: 0 }
  const dir = { x: 1, y: 0 }
  let distance = 0
  let last = performance.now()

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (runState.status === 'running') {
      distance += 140 * dt
      const segments = traceBeam(origin, dir, level.prisms, 4000)
      runState = updateRun(runState, level, segments, distance)
      if (runState.status === 'over') {
        // auto-restart after a beat
        setTimeout(() => {
          resetTargets(level)
          runState = createRunState(level)
          distance = 0
        }, 1200)
      }
      renderer.render({ level, segments, runState, cameraX: distance - 80, time: now / 1000 })
    } else {
      const segments = traceBeam(origin, dir, level.prisms, 4000)
      renderer.render({ level, segments, runState, cameraX: distance - 80, time: now / 1000 })
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.addEventListener('resize', () => renderer.resize())
}
