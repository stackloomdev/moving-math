// The shapes behind the front page. Seven numbers per point: position xyz, tone, normal xyz

const TAU = Math.PI * 2
const { sin, cos, abs, exp, hypot } = Math

/** Seeded random numbers, so the shapes look the same on every visit */
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = v => {
  const l = hypot(...v) || 1
  return v.map(c => c / l)
}

/** Center it and scale it to a common size */
function normalize(data, radius = 1.15) {
  const lo = [1e9, 1e9, 1e9]
  const hi = [-1e9, -1e9, -1e9]
  for (let i = 0; i < data.length; i += 7)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], data[i + k])
      hi[k] = Math.max(hi[k], data[i + k])
    }
  const mid = lo.map((v, k) => (v + hi[k]) / 2)
  let far = 0
  for (let i = 0; i < data.length; i += 7) far = Math.max(far, hypot(data[i] - mid[0], data[i + 1] - mid[1], data[i + 2] - mid[2]))
  for (let i = 0; i < data.length; i += 7) for (let k = 0; k < 3; k++) data[i + k] = ((data[i + k] - mid[k]) / far) * radius
  return data
}

/** Scatter n points evenly over the surface f(u, v): more where the area is large, fewer where it is small */
function surface(n, f, tone = u => u) {
  const data = new Float32Array(n * 7)
  const rnd = random(7)
  const e = 1e-3
  const sample = (u, v) => {
    const p = f(u, v)
    const a = f(u + e, v)
    const b = f(u, v + e)
    const normal = cross([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]])
    return [p, normal, hypot(...normal)]
  }
  let most = 0
  for (let i = 0; i < 4000; i++) most = Math.max(most, sample(rnd(), rnd())[2])
  for (let i = 0, k = 1; i < n; k++) {
    const u = (0.5 + k * 0.7548776662466927) % 1
    const v = (0.5 + k * 0.5698402909980532) % 1
    const [p, m, area] = sample(u, v)
    if (rnd() * most > area) continue
    data.set([p[0], p[1], p[2], tone(u, v), m[0] / area, m[1] / area, m[2] / area], i++ * 7)
  }
  return normalize(data)
}

/** Trefoil knot: a tube tied in a knot */
function knot(n) {
  const line = t => [(2 + cos(3 * t)) * cos(2 * t), (2 + cos(3 * t)) * sin(2 * t), 1.25 * sin(3 * t)]
  return surface(n, (u, v) => {
    const p = line(u * TAU)
    const q = line(u * TAU + 0.01)
    const t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])
    const b = unit(cross(t, [q[0] + p[0], q[1] + p[1], q[2] + p[2]]))
    const m = cross(b, t)
    const [c, s] = [0.56 * cos(v * TAU), 0.56 * sin(v * TAU)]
    return [p[0] + m[0] * c + b[0] * s, p[1] + m[1] * c + b[1] * s, p[2] + m[2] * c + b[2] * s]
  }, u => u * 2)
}

/** Lorenz attractor. Points are stored in time order, so sliding the starting index makes them flow along the path */
export const FLOW = 6000
function lorenz(n) {
  const total = n + FLOW
  const data = new Float32Array(total * 7)
  let [x, y, z] = [0.1, 0, 0]
  const dt = 0.0032
  for (let i = -3000; i < total; i++) {
    const [dx, dy, dz] = [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z]
    x += dx * dt
    y += dy * dt
    z += dz * dt
    if (i < 0) continue
    const v = hypot(dx, dy, dz)
    data.set([x, z, y, v / 190, dx / v, dz / v, dy / v], i * 7)
  }
  return normalize(data, 1.3)
}

/** Gyroid: a surface, saddle-shaped everywhere, that splits space in two. Scatter points, then slide them onto it along the gradient */
function gyroid(n) {
  const data = new Float32Array(n * 7)
  const rnd = random(11)
  const s = 5.4
  for (let i = 0; i < n;) {
    let [x, y, z] = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1].map(c => c * s)
    if (hypot(x, y, z) > s) continue
    let g
    for (let k = 0; k < 4; k++) {
      const f = sin(x) * cos(y) + sin(y) * cos(z) + sin(z) * cos(x)
      g = [cos(x) * cos(y) - sin(z) * sin(x), cos(y) * cos(z) - sin(x) * sin(y), cos(z) * cos(x) - sin(y) * sin(z)]
      const m = f / (g[0] ** 2 + g[1] ** 2 + g[2] ** 2 + 1e-6)
      x -= g[0] * m
      y -= g[1] * m
      z -= g[2] * m
    }
    if (hypot(x, y, z) > s) continue
    data.set([x, y, z, hypot(x, y, z) / s, ...unit(g)], i++ * 7)
  }
  return normalize(data, 1.12)
}

/** Klein bottle: a bottle with no inside */
const klein = n => surface(n, (a, b) => {
  const [u, v] = [a * Math.PI, b * TAU]
  const [cu, su, cv, sv] = [cos(u), sin(u), cos(v), sin(v)]
  return [
    (-2 / 15) * cu * (3 * cv - 30 * su + 90 * cu ** 4 * su - 60 * cu ** 6 * su + 5 * cu * cv * su),
    (-1 / 15) * su * (3 * cv - 3 * cu ** 2 * cv - 48 * cu ** 4 * cv + 48 * cu ** 6 * cv - 60 * su + 5 * cu * cv * su - 5 * cu ** 3 * cv * su - 80 * cu ** 5 * cv * su + 80 * cu ** 7 * cv * su),
    (2 / 15) * (3 + 5 * cu * su) * sv,
  ]
})

/** Seashell: it turns while growing by a fixed ratio */
const shell = n => surface(n, (a, b) => {
  const t = a * TAU * 5
  const [k, v] = [exp(0.17 * (t - TAU * 5)), b * TAU]
  const rib = 1 + 0.045 * cos(t * 14)
  return [k * (1 + rib * cos(v)) * cos(t), k * (rib * sin(v) * 1.15 - 2.6) + 1.3, k * (1 + rib * cos(v)) * sin(t)]
}, u => u * 1.5)

/** Spherical harmonic Y(5,3): petals that turn up in quantum mechanics and acoustics */
const harmonic = n => surface(n, (a, b) => {
  const [t, p] = [a * Math.PI, b * TAU]
  const r = abs(sin(t) ** 3 * (9 * cos(t) ** 2 - 1) * cos(3 * p)) + 0.02
  return [r * sin(t) * cos(p), r * cos(t), r * sin(t) * sin(p)]
}, (u, v) => (cos(v * TAU * 3) * (9 * cos(u * Math.PI) ** 2 - 1) > 0 ? 0.25 : 0.75))

export const builders = { knot, lorenz, gyroid, klein, shell, harmonic }
