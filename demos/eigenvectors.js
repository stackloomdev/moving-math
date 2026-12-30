// Eigenvectors: a disk of beads pushed through a 2×2 matrix. Color says which way each direction gets turned.
// The directions that are not turned at all are the eigenvectors, drawn as white chains
import { ramp } from '../lib/gl.js'

const TAU = Math.PI * 2
const css = ([r, g, b], a = 1) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`

/** The tour's matrix is [[1.2, 0.8], [c, 1.2]]: c is the one number that makes the eigenvectors close and vanish */
const family = c => [1.2, 0.8, c, 1.2]
export const MIRROR = [0, 1, 1, 0]
export const QUARTER = [0, -1, 1, 0]

const apply = ([a, b, c, d], x, y) => [a * x + b * y, c * x + d * y]

/** Real eigenvalues with a unit eigenvector each. Empty for rotations and for plain scaling (where every direction counts) */
function eigen([a, b, c, d]) {
  const disc = (a - d) ** 2 + 4 * b * c
  if (disc < -1e-9) return []
  const root = Math.sqrt(Math.max(0, disc))
  if (root < 1e-4 && Math.abs(b) < 1e-4 && Math.abs(c) < 1e-4) return []
  const values = root < 0.02 ? [(a + d) / 2] : [(a + d + root) / 2, (a + d - root) / 2]
  return values.map(l => {
    const p = [b, l - a], q = [l - d, c]
    let v = Math.hypot(...p) > Math.hypot(...q) ? p : q
    if (Math.hypot(...v) < 1e-6) v = Math.abs(l - a) < Math.abs(l - d) ? [1, 0] : [0, 1]
    const n = Math.hypot(...v)
    return { l, v: [v[0] / n, v[1] / n] }
  })
}

/** Sine of the angle between v and Av: zero exactly when v stays on its own line */
function turn(m, x, y) {
  const [u, w] = apply(m, x, y)
  const n = Math.hypot(x, y) * Math.hypot(u, w)
  return n < 1e-9 ? 0 : (x * w - y * u) / n
}

function stamp(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const x = c.getContext('2d')
  const shade = x.createRadialGradient(18, 16, 2, 24, 24, 23)
  shade.addColorStop(0, css(color.map(v => Math.min(1, v * 1.15 + 0.3))))
  shade.addColorStop(0.55, css(color))
  shade.addColorStop(1, css(color.map(v => v * 0.6)))
  x.fillStyle = shade
  x.arc(24, 24, 23, 0, TAU)
  x.fill()
  return c
}

/** c over time: two directions, they close, one, none, and back. Pairs of [seconds, c] */
const TOUR = [[0, 0.7], [1.5, 0.7], [5, 0], [6.5, 0], [8.5, -0.8], [11.5, -0.8], [16, 0.8], [19, 0.8], [21, 0.7]]
function tour(t) {
  const s = t % 21
  const i = TOUR.findIndex(k => k[0] > s)
  const [t0, a] = TOUR[i - 1], [t1, b] = TOUR[i]
  const u = (s - t0) / (t1 - t0)
  return a + (b - a) * u * u * (3 - 2 * u)
}

/** What is written on the stage */
export const words = {
  en: { same: l => `Same line!  Av = ${l} v`, turned: a => `Av is turned ${a}° away from v`, and: '  and  ', every: 'every direction is an eigenvector', none: 'no real eigenvector' },
  zh: { same: l => `在同一条线上！Av = ${l} v`, turned: a => `Av 偏离了 v ${a}°`, and: ' 和 ', every: '每个方向都是特征向量', none: '没有实特征向量' },
}

export const eigenvectors = {
  /** c empty: the tour runs. m: a matrix of the visitor's own, which wins over c */
  defaults: { c: null, m: null, words: words.en },
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    const color = ramp(['#0a6cff', '#19c8ff', '#fff3c4', '#ff8a3d', '#ff2472'])
    const stamps = Array.from({ length: 41 }, (_, i) => stamp(color(i / 40)))
    const shaded = Array.from({ length: 41 }, (_, i) => stamp(color(i / 40).map(v => v * 0.55)))
    const pearl = stamp([1, 0.97, 0.82])
    let now = state.m ? [...state.m] : family(state.c ?? tour(view.t))
    let held = null // 0 or 1: a column of the matrix. 'v': the test arrow
    let probe = null
    let pause = 0
    let hold = 0

    const unit = () => Math.min(view.w, view.h) * 0.31
    const mouse = () => [(pointer.x - view.w / 2) / unit(), (view.h / 2 - pointer.y) / unit()]
    const at = (px, py) => [view.w / 2 + px * unit(), view.h / 2 - py * unit()]
    const knobs = () => [[now[0], now[2]], [now[1], now[3]]]

    function line(from, to, width, style) {
      x.strokeStyle = style
      x.lineWidth = width
      x.beginPath()
      x.moveTo(...from)
      x.lineTo(...to)
      x.stroke()
    }
    function arrow(to, width, fill) {
      const o = at(0, 0), p = at(...to)
      const a = Math.atan2(p[1] - o[1], p[0] - o[0]), len = Math.hypot(p[0] - o[0], p[1] - o[1])
      const head = Math.min(width * 3, len * 0.6)
      for (const [grow, style] of [[6, '#1b0d38'], [0, fill]]) {
        const neck = [p[0] - Math.cos(a) * head * 0.8, p[1] - Math.sin(a) * head * 0.8]
        line(o, neck, width + grow, style)
        x.beginPath()
        x.moveTo(p[0] + Math.cos(a) * grow, p[1] + Math.sin(a) * grow)
        for (const side of [-1, 1]) x.lineTo(p[0] - Math.cos(a) * head + Math.sin(a) * side * (head * 0.55 + grow / 2), p[1] - Math.sin(a) * head - Math.cos(a) * side * (head * 0.55 + grow / 2))
        x.fillStyle = style
        x.fill()
      }
    }
    function write(text, px, py, size, fill, align = 'left') {
      x.font = `700 ${size}px "Source Sans 3", system-ui, sans-serif`
      x.textAlign = align
      x.textBaseline = 'middle'
      x.lineJoin = 'round'
      x.lineWidth = size * 0.3
      x.strokeStyle = '#1b0d38'
      x.strokeText(text, px, py)
      x.fillStyle = fill
      x.fillText(text, px, py)
    }

    return {
      press() {
        const near = knobs().map(k => Math.hypot(...at(...k).map((v, i) => v - [pointer.x, pointer.y][i])))
        const best = near[0] < near[1] ? 0 : 1
        held = near[best] < 30 ? best : 'v'
        if (held !== 'v') { state.m = [...now]; state.c = null }
      },
      release() { held = null; pause = 3 },
      set(patch) {
        if (patch.c != null) state.m = null
        else if (patch.m) state.c = null
      },
      frame(dt) {
        if (held === 0 || held === 1) {
          const [px, py] = mouse().map(v => Math.round(Math.max(-2, Math.min(2, v)) * 10) / 10)
          state.m = held === 0 ? [px, state.m[1], py, state.m[3]] : [state.m[0], px, state.m[2], py]
        }
        const goal = state.m ?? family(state.c ?? tour(view.t))
        const k = 1 - Math.exp(-dt * (held === null ? 6 : 25))
        now = now.map((v, i) => (Math.abs(goal[i] - v) < 0.002 ? goal[i] : v + (goal[i] - v) * k))
        state.now = now[2]

        // the hand, and for a moment after it lets go, holds the disk at its stretched shape and shows a test arrow
        pause = Math.max(0, pause - dt)
        const touching = held === 'v' || (held === null && pointer.over)
        if (touching) {
          const [px, py] = mouse()
          if (Math.hypot(px, py) > 0.05) probe = Math.atan2(py, px)
        } else if (held === null && pause === 0) probe = null

        // 0 = where the dots start, 1 = where the matrix puts them
        const wave = Math.max(0, Math.min(1, 0.5 + 0.8 * Math.cos(view.t * 1.6)))
        hold += ((held !== null || probe != null ? 1 : 0) - hold) * (1 - Math.exp(-dt * 8))
        const eased = wave * wave * (3 - 2 * wave)
        const s = eased + (1 - eased) * hold
        const m = [1 - s + s * now[0], s * now[1], s * now[2], 1 - s + s * now[3]]

        const U = unit(), found = eigen(now)
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.clearRect(0, 0, view.w, view.h)
        x.lineCap = 'round'

        // where the disk started
        x.strokeStyle = 'rgb(255 255 255 / .3)'
        x.lineWidth = 2
        x.beginPath()
        x.arc(...at(0, 0), U * 1.02, 0, TAU)
        x.stroke()
        // the rails: each eigenvector's whole line
        const far = Math.hypot(view.w, view.h) / U
        for (const { v } of found) line(at(v[0] * far, v[1] * far), at(-v[0] * far, -v[1] * far), 2, 'rgb(255 243 196 / .55)')

        const spokes = 96, rings = 19
        for (let j = 1; j <= rings; j++) {
          const r = j / rings, d = U * (0.022 + 0.03 * r)
          for (let i = 0; i < spokes; i++) {
            const a = ((i + (j % 2) * 0.12) / spokes) * TAU, vx = Math.cos(a) * r, vy = Math.sin(a) * r
            const tint = Math.max(-1, Math.min(1, turn(now, vx, vy) * 2.6))
            const p = at(...apply(m, vx, vy))
            x.drawImage((Math.floor(i / 6) % 2 ? shaded : stamps)[Math.round((tint + 1) * 20)], p[0] - d / 2, p[1] - d / 2, d, d)
          }
        }

        // the chains that only slide
        for (const { v } of found) {
          for (let j = -13; j <= 13; j++) {
            if (!j) continue
            const r = j / 13, d = U * (0.055 + 0.05 * Math.abs(r))
            const p = at(...apply(m, v[0] * r, v[1] * r))
            x.fillStyle = '#1b0d38'
            x.beginPath()
            x.arc(p[0], p[1], d / 2 + 2.5, 0, TAU)
            x.fill()
            x.drawImage(pearl, p[0] - d / 2, p[1] - d / 2, d, d)
          }
        }

        const size = Math.max(16, Math.min(26, view.w * 0.024))
        if (probe != null) {
          let a = probe, hit = null
          for (const e of found) for (const sign of [1, -1]) {
            const b = Math.atan2(sign * e.v[1], sign * e.v[0])
            if (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.06) { a = b; hit = e }
          }
          const v = [Math.cos(a), Math.sin(a)], w = apply(now, ...v)
          arrow(w, U * 0.055, hit ? '#fff3c4' : '#ff2472')
          arrow(v, U * 0.03, '#ffffff')
          write('v', ...at(v[0] * 1.14, v[1] * 1.14), size, '#ffffff', 'center')
          const n = Math.hypot(...w) || 1
          write('Av', ...at(w[0] * (1 + 0.2 / n), w[1] * (1 + 0.2 / n)), size, hit ? '#fff3c4' : '#ff8ab4', 'center')
          const angle = Math.abs(Math.atan2(v[0] * w[1] - v[1] * w[0], v[0] * w[0] + v[1] * w[1])) * 180 / Math.PI
          write(hit ? state.words.same(hit.l.toFixed(2)) : state.words.turned(angle.toFixed(0)), view.w / 2, view.h - size * 1.3, size * 1.15, hit ? '#fff3c4' : '#ffffff', 'center')
        }

        // the two knobs: where the matrix sends (1,0) and (0,1). Drag them to make your own
        if (pointer.hands) knobs().forEach((k, i) => {
          const p = at(...k)
          x.beginPath()
          x.arc(p[0], p[1], 13, 0, TAU)
          x.fillStyle = '#1b0d38'
          x.fill()
          x.lineWidth = 4
          x.strokeStyle = '#7dffb2'
          x.stroke()
          write(i ? 'ĵ' : 'î', p[0] + 24, p[1] - 14, size, '#7dffb2', 'center')
        })

        if (view.w < 260) return
        const n = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(1)
        const top = size * 1.5, left = 18
        write('A =', left, top + size * 0.65, size, '#ffffff')
        const cx = left + size * 2.9
        for (const [i, v] of now.entries()) write(n(v), cx + (i % 2) * size * 2.4, top + Math.floor(i / 2) * size * 1.3, size, '#7dffb2', 'center')
        for (const [edge, dir] of [[cx - size * 1.2, 1], [cx + size * 3.6, -1]]) {
          x.strokeStyle = '#ffffff'
          x.lineWidth = 2
          x.beginPath()
          for (const [px, py] of [[edge + dir * 6, top - size * 0.7], [edge, top - size * 0.7], [edge, top + size * 2], [edge + dir * 6, top + size * 2]]) x.lineTo(px, py)
          x.stroke()
        }
        const [a, b, c, d] = now
        const scaling = !found.length && (a - d) ** 2 + 4 * b * c >= -1e-9
        const say = found.length ? `λ = ${found.map(e => e.l.toFixed(2)).join(state.words.and)}` : scaling ? state.words.every : state.words.none
        write(say, left, top + size * 3.3, size, found.length || scaling ? '#fff3c4' : '#ff8ab4')
      },
    }
  },
}

export const facts = [
  ['At c = 0.8 the eigenvalues are 2 and 0.4', () => { const e = eigen(family(0.8)); return Math.abs(e[0].l - 2) < 1e-9 && Math.abs(e[1].l - 0.4) < 1e-9 }],
  ['Each drawn eigenvector satisfies Av = λv', () => [family(0.8), family(0.3), family(0), MIRROR, [2, 0, 0, 1], [1, 0, 1, 2]].every(m => eigen(m).every(({ l, v }) => { const w = apply(m, ...v); return Math.hypot(w[0] - l * v[0], w[1] - l * v[1]) < 1e-9 }))],
  ['The two directions close up as c falls to 0, where only one is left', () => { const gap = c => Math.acos(Math.abs(eigen(family(c)).reduce((a, e) => [a[0] * e.v[0], a[1] * e.v[1]], [1, 1]).reduce((p, q) => p + q))); return gap(0.8) > gap(0.2) && gap(0.2) > gap(0.01) && eigen(family(0)).length === 1 }],
  ['Below zero every direction turns the same way, so none is an eigenvector', () => eigen(family(-0.8)).length === 0 && Array.from({ length: 360 }, (_, i) => turn(family(-0.8), Math.cos(i * Math.PI / 180), Math.sin(i * Math.PI / 180))).every(s => s < -0.1)],
  ['A mirror has eigenvalues 1 and −1', () => eigen(MIRROR).map(e => e.l).join() === '1,-1'],
  ['Halfway between doing nothing and A, the eigenvectors are the same', () => eigen(family(0.8)).every(({ v }) => { const w = apply([1.1, 0.4, 0.4, 1.1], ...v); return Math.abs(v[0] * w[1] - v[1] * w[0]) < 1e-9 })],
]
