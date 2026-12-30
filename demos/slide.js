// The fastest slide: forty marbles on forty slides between the same two points, and one slide shaped by hand
import { ramp } from '../lib/gl.js'

const TAU = Math.PI * 2
const G = 9.81
const X = 2 // the finish is 2 across and 1 down
const N = 120
const XS = Array.from({ length: N + 1 }, (_, i) => X * (i / N) ** 2) // points crowd near the steep start
const SLOW = 0.42 // seconds of race per second on screen
const METRES = Math.SQRT2 // times are shown for a slide 2 m high

/** The cycloid that starts at A and passes through B */
const END = (() => {
  let a = 2, b = 6
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; (m - Math.sin(m)) / (1 - Math.cos(m)) < X ? (a = m) : (b = m) }
  return a
})()
const R = 1 / (1 - Math.cos(END))
const BEST = XS.map(x => {
  let a = 0, b = END
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; R * (m - Math.sin(m)) < x ? (a = m) : (b = m) }
  return R * (1 - Math.cos(a))
})
/** k = 0 is straight, 1 is the cycloid, 4 is dug far too deep */
const depth = k => XS.map((x, i) => (i === N ? 1 : Math.max(0, x / X + k * (BEST[i] - x / X))))
const STRAIGHT = depth(0)

/** A marble without friction on a slide of straight pieces: it speeds up evenly on each one */
function run(ys) {
  const t = [0], v = [0]
  for (let i = 1; i <= N; i++) {
    v[i] = Math.sqrt(2 * G * ys[i])
    t[i] = t[i - 1] + (2 * Math.hypot(XS[i] - XS[i - 1], ys[i] - ys[i - 1])) / Math.max(1e-6, v[i] + v[i - 1])
  }
  return { ys, t, v, end: t[N] }
}
/** Where the marble is after T seconds: [x, y, slope x, slope y] */
function where(s, T) {
  if (T >= s.end) return [X + s.v[N] * (T - s.end), 1, 1, 0]
  let a = 0, b = N
  while (b - a > 1) { const m = (a + b) >> 1; s.t[m] <= T ? (a = m) : (b = m) }
  const dx = XS[b] - XS[a], dy = s.ys[b] - s.ys[a], long = Math.hypot(dx, dy) || 1
  const tau = T - s.t[a], acc = (s.v[b] - s.v[a]) / (s.t[b] - s.t[a])
  const f = Math.min(1, (s.v[a] * tau + (acc * tau * tau) / 2) / long)
  return [XS[a] + dx * f, s.ys[a] + dy * f, dx / long, dy / long]
}

const css = ([r, g, b], a = 1) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`
function stamp(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const x = c.getContext('2d')
  const shade = x.createRadialGradient(36, 32, 4, 48, 48, 47)
  shade.addColorStop(0, css(color.map(v => Math.min(1, v * 0.4 + 0.66))))
  shade.addColorStop(0.45, css(color))
  shade.addColorStop(1, css(color.map(v => v * 0.55)))
  x.fillStyle = shade
  x.arc(48, 48, 47, 0, TAU)
  x.fill()
  return c
}

/** What is written on the stage */
export const words = { en: { curved: 'curved', straight: 'straight', yours: 'yours', seconds: 's' }, zh: { curved: '弯的', straight: '直的', yours: '你的', seconds: '秒' } }

export const slide = {
  defaults: { show: 'lots', mine: null, words: words.en },
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    const hue = ramp(['#ffffff', '#ffe03d', '#ff9a2e', '#ff4f8b', '#c77dff'])
    const tint = k => hue(k < 1 ? k * 0.25 : 0.25 + (k - 1) * 0.25)
    const fan = Array.from({ length: 41 }, (_, i) => {
      const k = i / 10
      return { k, ...run(depth(k)), color: tint(k), ball: stamp(tint(k)) }
    })
    const straight = fan[0], best = fan[10]
    const mint = [0.22, 0.96, 0.62]
    const green = stamp(mint)
    let mine = state.mine ? run(state.mine) : null
    let T = 0.34, hold = 0, held = false, froze = false

    const restart = () => { T = 0; hold = 0.5; froze = false }
    const frameOf = () => {
      const s = Math.min(view.w / 2.28, view.h / 2.16)
      return { s, ox: (view.w - s * 2.1) / 2, oy: Math.max(s * 0.1, (view.h - s * 2.1) / 2) }
    }

    /** Pull the hand-shaped slide towards the pointer, like bending a wire */
    function bend() {
      const { s, ox, oy } = frameOf()
      const px = Math.min(X - 0.2, Math.max(0.12, (pointer.x - ox) / s))
      const py = Math.min(1.95, Math.max(0.03, (pointer.y - oy) / s))
      const ys = (state.mine ?? STRAIGHT).slice()
      let i = 1
      while (XS[i] < px) i++
      const pull = py - ys[i]
      const pin = u => Math.min(1, u / 0.12, (X - u) / 0.3)
      for (let j = 1; j < N; j++) {
        const w = Math.exp(-(((XS[j] - px) / (XS[j] < px ? 0.25 + px * 0.55 : 0.85)) ** 2))
        ys[j] = Math.min(1.95, Math.max(0.03, ys[j] + pull * w * (pin(XS[j]) / pin(px))))
      }
      state.mine = ys
      mine = run(ys)
    }

    return {
      press() { held = true },
      release() { held = false; restart() },
      set(patch) {
        if ('mine' in patch) mine = state.mine ? run(state.mine) : null
        restart()
      },
      frame(dt) {
        if (held && !pointer.down) held = false
        const lots = state.show === 'lots'
        if (held) { bend(); T = 0; froze = false; hold = 0.15 }
        else if (hold > 0) hold -= dt
        else {
          const before = T
          T += dt * SLOW
          // stop the world for a moment as the winner arrives, so everyone can see who is where
          if (!froze && before < best.end && T >= best.end) { T = best.end; hold = 1.3; froze = true }
          const last = Math.max(straight.end, lots ? fan[40].end : 0, mine ? Math.min(mine.end, 2.2) : 0)
          if (T > last + 0.45) restart()
        }

        const { s, ox, oy } = frameOf()
        const px = u => ox + u * s, py = u => oy + u * s
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.clearRect(0, 0, view.w, view.h)
        x.lineCap = x.lineJoin = 'round'

        const path = (ys, down = 0) => {
          x.beginPath()
          x.moveTo(px(0), py(0) + down)
          for (let i = 1; i <= N; i++) x.lineTo(px(XS[i]), py(ys[i]) + down)
          x.lineTo(view.w + 20, py(1) + down)
        }
        const slide = (ys, color, wide) => {
          path(ys, wide * 0.55)
          x.strokeStyle = 'rgb(4 10 90 / .55)'
          x.lineWidth = wide
          x.stroke()
          path(ys)
          x.strokeStyle = color
          x.stroke()
        }

        // the post at the start and the finish line
        x.strokeStyle = 'rgb(255 255 255 / .35)'
        x.lineWidth = s * 0.012
        x.setLineDash([s * 0.02, s * 0.035])
        x.beginPath()
        x.moveTo(px(X), py(0.55))
        x.lineTo(px(X), py(1.02))
        x.stroke()
        x.setLineDash([])
        const sq = s * 0.045
        for (let i = 0; i < 8; i++) {
          x.fillStyle = (i + (i >> 1)) % 2 ? '#0b1466' : '#ffffff'
          x.fillRect(px(X) - sq + (i % 2) * sq, py(0.55) - sq * 4 + (i >> 1) * sq, sq, sq)
        }

        if (lots) for (let i = 40; i > 0; i--) {
          if (i === 10) continue
          path(fan[i].ys)
          x.strokeStyle = css(fan[i].color, 0.5)
          x.lineWidth = Math.max(1.5, s * 0.008)
          x.stroke()
        }
        const thick = Math.max(4, s * 0.028)
        slide(straight.ys, '#ffffff', thick)
        slide(best.ys, '#ffe03d', thick)
        if (mine) slide(mine.ys, css(mint), thick)

        // footprints at equal times: the further apart, the faster
        const heroes = [straight, best, ...(mine ? [mine] : [])]
        x.fillStyle = '#0b1466'
        for (const h of heroes) for (let u = 0.1; u < Math.min(T, h.end); u += 0.1) {
          const [a, b] = where(h, u)
          x.beginPath()
          x.arc(px(a), py(b), thick * 0.62, 0, TAU)
          x.fill()
        }

        const marble = (h, ball, r, at = T) => {
          const [a, b, tx, ty] = where(h, at)
          const cx = px(a) + ty * r * 0.8, cy = py(b) - tx * r * 0.8
          x.drawImage(ball, cx - r, cy - r, r * 2, r * 2)
        }
        if (lots) for (let i = 40; i > 0; i--) if (i !== 10) marble(fan[i], fan[i].ball, s * 0.046)
        marble(straight, straight.ball, s * 0.09)
        marble(best, best.ball, s * 0.09)
        if (mine) marble(mine, green, s * 0.09)

        // who has arrived, and when: written above the finish line, clear of the close button in the corner
        const edge = Math.min(view.w - 84, px(X) + sq)
        const size = Math.max(13, Math.min(26, s * 0.075))
        x.textAlign = 'right'
        x.textBaseline = 'middle'
        x.font = `800 ${size}px system-ui, sans-serif`
        const rows = [[state.words.curved, best, '#ffe03d'], [state.words.straight, straight, '#ffffff'], ...(mine ? [[state.words.yours, mine, css(mint)]] : [])]
        rows.forEach(([name, h, color], i) => {
          x.fillStyle = color
          const time = T >= h.end ? `${(h.end * METRES).toFixed(2)} ${state.words.seconds}` : `${(Math.min(T, h.end) * METRES).toFixed(2)}`
          x.globalAlpha = T >= h.end ? 1 : 0.6
          x.fillText(`${name}  ${time.padStart(6)}`, edge, 22 + i * size * 1.35)
          x.globalAlpha = 1
        })
      },
    }
  },
}

const straightTime = run(STRAIGHT).end, bestTime = run(BEST.map((y, i) => (i === N ? 1 : y))).end
const length = ys => XS.slice(1).reduce((sum, u, i) => sum + Math.hypot(u - XS[i], ys[i + 1] - ys[i]), 0)

export const facts = [
  ['The straight slide takes 1.43 s and the cycloid 1.14 s on a 2 m high slide', () => Math.abs(straightTime * METRES - 1.43) < 0.006 && Math.abs(bestTime * METRES - 1.14) < 0.006],
  ['The computed cycloid time matches the exact formula', () => Math.abs(bestTime - END * Math.sqrt(R / G)) < 5e-4],
  ['The curved road is longer than the straight one', () => length(depth(1)) > length(STRAIGHT)],
  ['No other slide in the fan beats the cycloid', () => Array.from({ length: 41 }, (_, i) => run(depth(i / 10)).end).every((t, i) => i === 10 || t > bestTime)],
  ['Dug too deep, a curve is slower than the straight slide', () => run(depth(4)).end > straightTime],
  ['Small random bends of the cycloid never make it faster', () => { let s = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 200 }, () => { const a = (rnd() - 0.5) * 0.2, n = 1 + Math.floor(rnd() * 5); return run(BEST.map((y, i) => (i === N ? 1 : Math.max(0, y + a * Math.sin((n * Math.PI * XS[i]) / X))))).end }).every(t => t > bestTime - 1e-4) }],
]
