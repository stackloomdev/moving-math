// Honeycomb: soft round rooms squeeze each other into hexagons. A bee stirs them, triangles and squares cost more wax.
// Every wall is a real Voronoi cell, recomputed each frame; the wax number is measured from those walls.

const TAU = Math.PI * 2
const N = 144
const HEX = 2 * Math.sqrt(6 * Math.tan(Math.PI / 6)) // wall around one hexagon of area 1
const A = Math.sqrt(3) / 2 // area of one room, when the distance between hexagon centres is 1
const SIDE = Math.sqrt(2) // triangle of that area
// where 144 rooms sit for each way of building, and how big the repeating patch is
const BUILD = {
  bee: { w: 12, h: 12 * A, at: i => [(i % 12) + (Math.floor(i / 12) % 2) / 2 + 0.25, (Math.floor(i / 12) + 0.5) * A] },
  square: { w: 12 * Math.sqrt(A), h: 12 * Math.sqrt(A), at: i => [((i % 12) + 0.5) * Math.sqrt(A), (Math.floor(i / 12) + 0.5) * Math.sqrt(A)] },
  tri: { w: 9 * SIDE, h: 8 * SIDE * A, at: i => [(((i % 18) + 0.5) * SIDE) / 2, (Math.floor(i / 18) + (((i % 18) + Math.floor(i / 18)) % 2 ? 1 / 3 : 2 / 3)) * SIDE * A] },
}
// honey color by number of walls: [light, middle, deep]
const HUES = {
  3: ['#ffb0a0', '#ff5d4d', '#c9241f'],
  4: ['#bdf3ff', '#35c8f0', '#0a7fb8'],
  5: ['#ffc4e4', '#ff5fae', '#c01872'],
  6: ['#fff0a0', '#ffbb12', '#d96a00'],
  7: ['#d5ffb8', '#5fd65a', '#168a3c'],
}
const wrap = (d, L) => d - L * Math.round(d / L)
const smooth = t => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }

/** The room around point i: a big square cut down by the halfway line to every neighbor */
function room(P, i, W, H) {
  const near = []
  for (let j = 0; j < P.length; j++) {
    if (j === i) continue
    const x = wrap(P[j][0] - P[i][0], W), y = wrap(P[j][1] - P[i][1], H), q = x * x + y * y
    if (q < 7.5) near.push([x, y, q])
  }
  near.sort((a, b) => a[2] - b[2])
  let poly = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]
  for (const [x, y, q] of near) {
    const out = []
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length]
      const u = a[0] * x + a[1] * y - q / 2, v = b[0] * x + b[1] * y - q / 2
      if (u <= 0) out.push(a)
      if (u * v < 0) out.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)])
    }
    poly = out
  }
  let area = 0, cx = 0, cy = 0, wall = 0, sides = 0
  const edges = []
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k], b = poly[(k + 1) % poly.length], c = a[0] * b[1] - a[1] * b[0]
    area += c / 2; cx += ((a[0] + b[0]) * c) / 6; cy += ((a[1] + b[1]) * c) / 6
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy)
    wall += l
    if (l > 0.09) sides++
    if (l > 1e-6) edges.push([dy / l, -dx / l, (a[0] * dy - a[1] * dx) / l]) // outward normal and distance
  }
  return { cx: cx / area, cy: cy / area, wall, sides, edges }
}

/** How far the soft room reaches in 64 directions: its walls, or its own round belly, whichever comes first */
const RAYS = Array.from({ length: 64 }, (_, k) => [Math.cos((k / 64) * TAU), Math.sin((k / 64) * TAU)])
function outline(edges, belly) {
  return RAYS.map(([ux, uy]) => {
    let sum = belly ** -22
    for (const [nx, ny, h] of edges) { const c = nx * ux + ny * uy; if (c > 0.05) sum += (c / h) ** 22 }
    return sum ** (-1 / 22)
  })
}

/** What is written on the stage */
export const words = { en: { wax: 'extra wax', gaps: 'empty space' }, zh: { wax: '多费蜡', gaps: '空地' } }

export const honeycomb = {
  defaults: { squeeze: null, shape: 'bee', words: words.en },
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    const glaze = {}
    for (const [n, [light, mid, deep]] of Object.entries(HUES)) {
      const g = x.createRadialGradient(-0.14, -0.17, 0.02, 0, 0, 0.62)
      g.addColorStop(0, light); g.addColorStop(0.45, mid); g.addColorStop(1, deep)
      glaze[n] = g
    }
    let P, rough
    const size = { w: BUILD.bee.w, h: BUILD.bee.h }
    let clock = 0, squeeze = 0, idle = 99, shape = state.shape, nudge = 0
    const bee = { x: -2, y: 0, vx: 1, on: false }

    /** A roughly built comb: every room a little off its place */
    const scatter = () => Array.from({ length: N }, (_, i) => { const [a, b] = BUILD.bee.at(i); return [a + (Math.random() - 0.5) * 0.55, b + (Math.random() - 0.5) * 0.55] })
    const restart = () => { P = scatter(); clock = 0; squeeze = 0; idle = 99; rough = null; shape = state.shape = 'bee'; state.squeeze = null }
    P = scatter()

    return {
      again() { restart(); nudge = 0 },
      frame(dt) {
        if (state.shape !== shape) { // a button changed the way of building
          shape = state.shape
          if (shape === 'bee') { nudge = 1.2; clock = 4.5; idle = 99 }
        }
        const d = Math.min(view.w, view.h) / 6.6 // distance between two rooms on screen
        const goal = BUILD[shape]
        const ease = 1 - Math.exp(-dt * 4)
        const sx = size.w, sy = size.h
        size.w += (goal.w - size.w) * ease
        size.h += (goal.h - size.h) * ease
        const W = size.w, H = size.h
        for (const p of P) { p[0] *= W / sx; p[1] *= H / sy }

        // who holds the bee: the visitor, or the tour
        const held = pointer.down && pointer.hands
        const hovering = pointer.over && !pointer.hands
        idle = held || hovering ? 0 : idle + dt
        const touring = idle > 9 && shape === 'bee'
        if (touring) clock += dt
        const T = 19
        if (clock >= T) { clock -= T; rough = null }
        const stirring = touring && clock > 8.5 && clock < 12
        let want = 1
        if (touring) want = clock < 1 ? 0 : clock < 17 ? smooth((clock - 1) / 3.5) : 1 - smooth((clock - 17) / 1.4)
        squeeze += ((state.squeeze ?? want) - squeeze) * (1 - Math.exp(-dt * 8))
        state.now = squeeze

        let bx = null, by = null
        if (held || hovering) { bx = (pointer.x - view.w / 2) / d + W / 2; by = (pointer.y - view.h / 2) / d + H / 2 }
        else if (stirring) {
          const u = (clock - 8.5) / 3.5
          bx = W / 2 + ((u * 2 - 1) * (view.w / 2 + d)) / d
          by = H / 2 + Math.sin(u * 7.5) * 1.5
        }
        if (bx !== null) {
          if (!bee.on) { bee.x = bx; bee.y = by }
          const nx = bee.x + (bx - bee.x) * (1 - Math.exp(-dt * 18))
          if (Math.abs(nx - bee.x) > 0.01) bee.vx = Math.sign(nx - bee.x)
          bee.x = nx
          bee.y += (by - bee.y) * (1 - Math.exp(-dt * 18))
          for (const p of P) {
            const dx = wrap(p[0] - bee.x, W), dy = wrap(p[1] - bee.y, H), r = Math.hypot(dx, dy) || 1
            if (r < 1.3) { p[0] += (dx / r) * (1.3 - r) * dt * 16; p[1] += (dy / r) * (1.3 - r) * dt * 16 }
          }
        }
        bee.on = bx !== null

        const rooms = P.map((_, i) => room(P, i, W, H))

        // draw
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.clearRect(0, 0, view.w, view.h)
        const belly = 0.465 + 0.45 * squeeze ** 1.5
        const shown = []
        let covered = 0
        rooms.forEach((c, i) => {
          const far = outline(c.edges, belly)
          for (let k = 0; k < 64; k++) covered += 0.5 * far[k] * far[(k + 1) % 64] * Math.sin(TAU / 64)
          const path = new Path2D()
          far.forEach((r, k) => path[k ? 'lineTo' : 'moveTo'](RAYS[k][0] * r, RAYS[k][1] * r))
          path.closePath()
          const px = view.w / 2 + (((P[i][0] % W) + W) % W - W / 2) * d
          const py = view.h / 2 + (((P[i][1] % H) + H) % H - H / 2) * d
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            const qx = px + a * W * d, qy = py + b * H * d
            if (qx > -d && qx < view.w + d && qy > -d && qy < view.h + d) shown.push([qx, qy, path, c.sides])
          }
        })
        x.globalAlpha = smooth((squeeze - 0.55) / 0.35)
        x.fillStyle = '#fff3c4'
        x.fillRect(0, 0, view.w, view.h)
        x.globalAlpha = 1
        const put = (qx, qy, k) => x.setTransform(view.dpr * k, 0, 0, view.dpr * k, view.dpr * qx, view.dpr * qy)
        x.fillStyle = 'rgb(5 8 90 / .45)' // the shadow under the comb
        for (const [qx, qy, path] of shown) { put(qx + d * 0.07, qy + d * 0.11, d * 1.01); x.fill(path) }
        x.fillStyle = '#fff3c4' // wax
        x.strokeStyle = '#fff3c4'
        x.lineWidth = 0.025
        for (const [qx, qy, path] of shown) { put(qx, qy, d); x.fill(path); x.stroke(path) }
        x.textAlign = 'center'
        x.textBaseline = 'middle'
        x.font = `900 ${Math.round(d * 0.36)}px "Noto Sans SC", "PingFang SC", sans-serif`
        for (const [qx, qy, path, sides] of shown) { // honey
          const n = squeeze > 0.55 ? Math.max(3, Math.min(7, sides)) : 6
          put(qx, qy, d * 0.84)
          x.fillStyle = 'rgb(130 60 0 / .5)'
          x.fill(path)
          put(qx, qy + d * 0.022, d * 0.8)
          x.fillStyle = glaze[n]
          x.fill(path)
          x.fillStyle = 'rgb(255 255 255 / .75)'
          x.beginPath()
          x.ellipse(-0.14, -0.19, 0.085, 0.045, -0.6, 0, TAU)
          x.fill()
          if (shape === 'bee' && n !== 6) { // an odd room says how many walls it has
            put(qx, qy, 1)
            x.fillStyle = '#fff'
            x.fillText(sides, 0, d * 0.03)
          }
        }

        // the bee
        if (bee.on) {
          const qx = view.w / 2 + (bee.x - W / 2) * d, qy = view.h / 2 + (bee.y - H / 2) * d
          put(qx, qy, d * 0.95)
          if (bee.vx < 0) x.scale(-1, 1)
          x.rotate(Math.sin(view.t * 9) * 0.08)
          const oval = (cx, cy, rx, ry, color, turn = 0) => { x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, TAU); x.fill() }
          oval(0.08, 0.6, 0.45, 0.13, 'rgb(5 8 60 / .25)')
          const flap = 0.75 + 0.25 * Math.sin(view.t * 45)
          oval(-0.2, -0.45, 0.22, 0.36 * flap, 'rgb(255 255 255 / .85)', -0.6)
          x.strokeStyle = '#2a1500'; x.lineWidth = 0.05; x.lineCap = 'round'
          x.beginPath(); x.moveTo(0.4, -0.2); x.quadraticCurveTo(0.45, -0.55, 0.62, -0.55); x.stroke()
          oval(0, 0, 0.56, 0.4, '#2a1500')
          oval(0, 0, 0.51, 0.35, '#ffd21f')
          x.save(); x.beginPath(); x.ellipse(0, 0, 0.51, 0.35, 0, 0, TAU); x.clip()
          x.fillStyle = '#2a1500'; x.fillRect(-0.36, -0.4, 0.14, 0.8); x.fillRect(-0.06, -0.4, 0.14, 0.8)
          x.restore()
          oval(0.31, -0.06, 0.085, 0.1, '#2a1500')
          oval(0.34, -0.09, 0.03, 0.035, '#fff')
          oval(0.34, 0.11, 0.07, 0.04, '#ff7a9c')
          oval(0.02, -0.5, 0.2, 0.34 * (1.5 - flap), 'rgb(220 245 255 / .9)', 0.45)
        }

        // the one number
        const gap = Math.max(0, 1 - covered / (W * H))
        const wax = Math.max(0, rooms.reduce((s, c) => s + c.wall, 0) / N / Math.sqrt((W * H) / N) / HEX - 1)
        const word = squeeze > 0.55 ? `${state.words.wax} ${(wax * 100).toFixed(wax < 0.095 ? 1 : 0)}%` : `${state.words.gaps} ${Math.round(gap * 100)}%`
        const f = Math.max(24, Math.min(view.w, view.h) * 0.062)
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.font = `900 ${Math.round(f)}px "Noto Sans SC", "PingFang SC", sans-serif`
        const wide = x.measureText(word).width
        x.fillStyle = '#0d1680'
        x.beginPath()
        x.roundRect(14, 14, wide + f * 1.1, f * 1.75, f)
        x.fill()
        x.fillStyle = '#fff3c4'
        x.textAlign = 'left'
        x.fillText(word, 14 + f * 0.55, 14 + f * 0.92)

        // let the wax settle: each room drifts to the middle of its walls
        const k = 1 - Math.exp(-dt * 6)
        if (shape === 'bee') {
          nudge = Math.max(0, nudge - dt)
          if (touring && clock > 17) rough ??= scatter()
          rooms.forEach((c, i) => {
            P[i][0] += c.cx * k
            P[i][1] += c.cy * k
            const to = touring && clock > 17 ? rough[i] : nudge > 0 ? BUILD.bee.at(i) : null
            if (to) { P[i][0] += wrap(to[0] - P[i][0], W) * k; P[i][1] += wrap(to[1] - P[i][1], H) * k }
          })
        } else {
          P.forEach((p, i) => {
            const [a, b] = goal.at(i)
            p[0] += wrap((a * W) / goal.w - p[0], W) * k
            p[1] += wrap((b * H) / goal.h - p[1], H) * k
          })
        }
      },
    }
  },
}

const perWall = n => 2 * Math.sqrt(n * Math.tan(Math.PI / n))
export const facts = [
  ['only triangles, squares and hexagons fit round a corner with no gap', () => [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(n => Number.isInteger(+(360 / (180 - 360 / n)).toFixed(9))).join() === '3,4,6'],
  ['for the same room, squares cost 7.5% more wall than hexagons, triangles 22%', () => Math.abs(perWall(4) / perWall(6) - 1.0746) < 1e-3 && Math.abs(perWall(3) / perWall(6) - 1.2247) < 1e-3],
  ['packed circles still leave 9% empty', () => Math.abs(1 - Math.PI / Math.sqrt(12) - 0.0931) < 1e-3],
  ['the three arrangements give 144 rooms the same size', () => Object.values(BUILD).every(b => Math.abs((b.w * b.h) / N - A) < 1e-9)],
  ['the walls measured on the stage agree: +22%, +7.5%, 0%', () => ['tri', 'square', 'bee'].every((key, i) => { const b = BUILD[key], P = Array.from({ length: N }, (_, j) => b.at(j)); const wall = P.reduce((s, _, j) => s + room(P, j, b.w, b.h).wall, 0) / N / Math.sqrt(A); return Math.abs(wall / HEX - [1.2247, 1.0746, 1][i]) < 1e-3 })],
]
