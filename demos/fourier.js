// Fourier series: split every outline of a word into spinning circles, then let the circles draw it

const TAU = Math.PI * 2
const STEPS = 900 // sample points per outline
const WAVES = 160 // how many speeds to keep, in each direction
const PERIOD = 11

const COS = Array.from({ length: STEPS }, (_, i) => Math.cos((TAU * i) / STEPS))
const SIN = Array.from({ length: STEPS }, (_, i) => Math.sin((TAU * i) / STEPS))
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Draw the text on a hidden canvas and walk around the edge of the ink, giving one closed loop per outline */
async function outlines(text, style) {
  const font = size => style.replace('1em', `${size}px`)
  const size = Math.min(560, Math.round(2600 / [...text].length)) // the larger we draw, the smoother the edges
  try { await document.fonts.load(font(size), text) } catch { /* a system font will do */ }
  const paper = document.createElement('canvas')
  const x = paper.getContext('2d', { willReadFrequently: true })
  x.font = font(size)
  const w = Math.ceil(x.measureText(text).width) + 80
  const h = Math.round(size * 1.6)
  paper.width = w
  paper.height = h
  x.font = font(size)
  x.fillText(text, 40, size * 1.15)
  const pixels = x.getImageData(0, 0, w, h).data
  const ink = (i, j) => i >= 0 && j >= 0 && i < w && j < h && pixels[(j * w + i) * 4 + 3] > 127

  const edges = new Map()
  const edge = (x0, y0, x1, y1) => {
    const [a, b] = [y0 * (w + 1) + x0, y1 * (w + 1) + x1]
    edges.has(a) ? edges.get(a).push(b) : edges.set(a, [b])
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (!ink(i, j)) continue
      if (!ink(i, j - 1)) edge(i, j, i + 1, j)
      if (!ink(i + 1, j)) edge(i + 1, j, i + 1, j + 1)
      if (!ink(i, j + 1)) edge(i + 1, j + 1, i, j + 1)
      if (!ink(i - 1, j)) edge(i, j + 1, i, j)
    }
  }
  const loops = []
  for (const start of edges.keys()) {
    while (edges.get(start).length) {
      const loop = []
      let at = start
      while (edges.get(at)?.length) {
        at = edges.get(at).pop()
        loop.push([at % (w + 1), Math.floor(at / (w + 1))])
      }
      if (loop.length > size / 5) loops.push(loop)
    }
  }
  return loops.map(loop => loop.map(([i, j]) => [i / size, j / size])) // measured in letter heights
}

/** Discrete Fourier transform: an outline = a center plus many steadily turning circles, largest first */
export function toCircles(loop) {
  const n = loop.length
  const points = Array.from({ length: STEPS }, (_, m) => {
    let [x, y] = [0, 0]
    for (let k = -4; k <= 4; k++) {
      const p = loop[(Math.round((m * n) / STEPS) + k + n) % n] // average a few neighbors to hide the pixel stairs
      x += p[0] / 9
      y += p[1] / 9
    }
    return [x, y]
  })
  const waves = []
  let center = [0, 0]
  for (let k = -WAVES; k <= WAVES; k++) {
    let [re, im] = [0, 0]
    for (let m = 0; m < STEPS; m++) {
      const i = (((k * m) % STEPS) + STEPS) % STEPS
      re += points[m][0] * COS[i] + points[m][1] * SIN[i]
      im += points[m][1] * COS[i] - points[m][0] * SIN[i]
    }
    re /= STEPS
    im /= STEPS
    if (k === 0) center = [re, im]
    else waves.push({ k, re, im, r: Math.hypot(re, im) })
  }
  waves.sort((a, b) => b.r - a.r)
  return { center, waves }
}

export const fourier = {
  /** font takes any CSS font, with 1em as the size. ready is a promise to wait for first, such as a web font on its way */
  defaults: { font: '900 1em "Noto Serif SC","Songti SC","Times New Roman",serif', words: ['math', 'π', 'hello', '数学'], circles: 240, paper: '#e8301c', ink: '#ffffff', ready: null },
  create({ canvas, state, view, wake }) {
    const x = canvas.getContext('2d')
    let parts = []
    let traces = [] // the full path of each outline
    let box = { x: 0, y: 0, w: 1, h: 1 }
    let clock = 0
    let word = -1
    let job = 0

    function retrace() {
      const n = Math.min(state.circles, WAVES * 2)
      traces = parts.map(({ center, waves }) => {
        const line = new Float32Array(STEPS * 2)
        for (let m = 0; m < STEPS; m++) {
          let [px, py] = center
          for (let j = 0; j < n; j++) {
            const { k, re, im } = waves[j]
            const i = (((k * m) % STEPS) + STEPS) % STEPS
            px += re * COS[i] - im * SIN[i]
            py += re * SIN[i] + im * COS[i]
          }
          line[m * 2] = px
          line[m * 2 + 1] = py
        }
        return line
      })
    }

    async function load(text) {
      const mine = ++job
      await state.ready
      const loops = await outlines(text, state.font)
      if (mine !== job || !loops.length) return
      parts = loops.map(toCircles)
      const xs = loops.flat().map(p => p[0])
      const ys = loops.flat().map(p => p[1])
      const span = a => a.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [1e9, -1e9])
      const [[x0, x1], [y0, y1]] = [span(xs), span(ys)]
      box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: Math.max(y1 - y0, 0.7) }
      retrace()
      clock = 0
      wake(8.6)
    }
    const nextWord = () => load(state.words[(word = (word + 1) % state.words.length)])
    nextWord()

    return {
      set(patch) {
        if (patch.words) {
          word = -1
          nextWord()
        } else if (patch.circles) retrace()
      },
      frame(dt) {
        const before = clock
        clock += dt
        if (clock >= PERIOD) {
          clock -= PERIOD
          if (state.words.length > 1 && before < PERIOD) nextWord()
        }
        const drawn = smooth(0.2, 7, clock) * 0.35 + Math.min(1, Math.max(0, (clock - 0.2) / 6.8)) * 0.65
        const solid = smooth(6.9, 7.7, clock) * (1 - smooth(10.3, 11, clock))
        const rig = smooth(0, 0.7, clock) * (1 - smooth(6.7, 7.6, clock))
        const line = 1 - smooth(10.3, 11, clock)

        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.fillStyle = state.paper
        x.fillRect(0, 0, view.w, view.h)
        const zoom = Math.min((view.w * 0.84) / box.w, (view.h * 0.7) / box.h)
        x.translate(view.w / 2, view.h / 2)
        x.scale(zoom, zoom)
        x.translate(-box.x, -box.y)
        x.lineJoin = x.lineCap = 'round'
        x.strokeStyle = x.fillStyle = state.ink

        // what has been drawn so far
        const whole = Math.floor(drawn * STEPS)
        const all = new Path2D()
        x.lineWidth = Math.max(3, view.w / 250) / zoom
        x.globalAlpha = line
        for (const t of traces) {
          x.beginPath()
          for (let m = 0; m <= whole; m++) x.lineTo(t[(m % STEPS) * 2], t[(m % STEPS) * 2 + 1])
          x.stroke()
          if (solid) {
            for (let m = 0; m < STEPS; m++) m ? all.lineTo(t[m * 2], t[m * 2 + 1]) : all.moveTo(t[0], t[1])
            all.closePath()
          }
        }
        if (solid) {
          x.globalAlpha = solid
          x.fill(all, 'evenodd')
        }
        if (rig < 0.01) return

        // the circles at work
        const turn = TAU * drawn
        for (const { center, waves } of parts) {
          let [px, py] = center
          const arm = [px, py]
          for (let j = 0; j < Math.min(state.circles, waves.length); j++) {
            const { k, re, im, r } = waves[j]
            const [c, s] = [Math.cos(k * turn), Math.sin(k * turn)]
            if (r * zoom > 1.2) {
              x.beginPath()
              x.arc(px, py, r, 0, TAU)
              x.globalAlpha = rig * 0.07
              x.fill()
              x.globalAlpha = rig * Math.min(0.75, 0.42 + 5 / (r * zoom))
              x.lineWidth = 1.4 / zoom
              x.stroke()
            }
            px += re * c - im * s
            py += re * s + im * c
            arm.push(px, py)
          }
          x.globalAlpha = rig * 0.95
          x.lineWidth = 2.2 / zoom
          x.beginPath()
          for (let j = 0; j < arm.length; j += 2) x.lineTo(arm[j], arm[j + 1])
          x.stroke()
          for (const [size, alpha] of [[18, 0.18], [6, 1]]) {
            x.globalAlpha = rig * alpha
            x.beginPath()
            x.arc(px, py, size / zoom, 0, TAU)
            x.fill()
          }
        }
        x.globalAlpha = 1
      },
    }
  },
}
