// Sunflower: every new seed turns by the same angle. 137.5° packs them evenly; a hair off and the head splits into spokes
import { ramp } from '../lib/gl.js'

const TAU = Math.PI * 2
/** The golden angle: a full turn cut by the golden ratio, about 137.508° */
export const GOLDEN = 180 * (3 - Math.sqrt(5))

const PETAL = new Path2D('M0 0C.1 -.4 .6 -.5 1 0C.6 .5 .1 .4 0 0Z')
const FOLD = new Path2D('M0 0C.1 -.4 .6 -.5 1 0Z')
const css = ([r, g, b]) => `rgb(${r * 255} ${g * 255} ${b * 255})`

/** Paint one shiny seed in advance and stamp it from then on, so thousands stay cheap */
function stamp(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  const shade = x.createRadialGradient(24, 22, 3, 32, 32, 31)
  shade.addColorStop(0, css(color.map(v => Math.min(1, v * 1.25 + 0.16))))
  shade.addColorStop(0.5, css(color))
  shade.addColorStop(1, css(color.map(v => v * 0.55)))
  x.fillStyle = shade
  x.arc(32, 32, 31, 0, TAU)
  x.fill()
  return c
}

export const sunflower = {
  /** Leave angle empty and it sways on its own */
  defaults: { angle: null, seeds: 1100, petals: 55, ground: '#14603a', label: true },
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    const colors = ramp(['#2a1206', '#6b2f0a', '#c9620c', '#ffad14', '#ffdc4a'])
    const stamps = Array.from({ length: 24 }, (_, i) => stamp(colors(i / 23)))
    const gold = ramp(['#f07800', '#ffa400', '#ffcf1f', '#ffe562'])
    let angle = GOLDEN

    return {
      frame(dt) {
        const drift = Math.sin(view.t * 0.24)
        let goal = state.angle ?? GOLDEN + 1.1 * drift ** 5
        if (pointer.over && !pointer.hands && state.label) goal = GOLDEN + ((pointer.x / view.w) * 2 - 1) * 2.5
        angle += (goal - angle) * (1 - Math.exp(-dt * 7))

        state.now = angle
        const { seeds, petals } = state
        const R = Math.min(view.w, view.h) * 0.285
        const step = (angle * Math.PI) / 180
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.fillStyle = state.ground
        x.fillRect(0, 0, view.w, view.h)
        x.translate(view.w / 2, view.h / 2)
        x.rotate(view.t * 0.03)

        for (let i = petals - 1; i >= 0; i--) { // petals carry on the seed numbering
          const a = (seeds + i) * step
          const long = R * (0.74 + 0.1 * Math.sin(i * 2.1) + (i / petals) * 0.1)
          x.save()
          x.rotate(a)
          x.translate(R * 0.86, 0)
          x.scale(long, long * 0.42)
          x.fillStyle = css(gold(1 - i / petals))
          x.fill(PETAL)
          x.fillStyle = 'rgb(120 40 0 / .13)'
          x.fill(FOLD)
          x.restore()
        }
        x.fillStyle = '#3a1a08'
        x.beginPath()
        x.arc(0, 0, R * 1.01, 0, TAU)
        x.fill()
        const size = (R * 1.9) / Math.sqrt(seeds)
        for (let i = 0; i < seeds; i++) {
          const q = Math.sqrt((i + 0.5) / seeds)
          const d = size * (0.72 + 0.42 * q)
          x.drawImage(stamps[Math.min(23, Math.floor(q ** 1.5 * 24))], Math.cos(i * step) * R * q * 0.97 - d / 2, Math.sin(i * step) * R * q * 0.97 - d / 2, d, d)
        }

        if (!state.label) return
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.fillStyle = '#ffe562'
        x.font = `900 ${Math.round(Math.max(26, view.w * 0.07))}px "Noto Serif SC", serif`
        x.fillText(`${angle.toFixed(2)}°`, 22, Math.max(48, view.w * 0.07 + 24))
      },
    }
  },
}
