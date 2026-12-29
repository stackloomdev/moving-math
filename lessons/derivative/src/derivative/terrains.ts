import { say } from '../lang'

export type TerrainId = 'hills' | 'square' | 'double' | 'sine' | 'exp' | 'abs'

type Fn = (x: number) => number

type Terrain = {
  f: Fn
  df: Fn
  tex: string
  dtex: string
  note: string
  /** How far the rider can go */
  range: [number, number]
  /** What the picture must at least contain: left, right, bottom, top */
  view: [number, number, number, number]
  /** Bottom and top of the slope graph */
  slopes: [number, number]
  start: number
  /** Where the board lies level. The rider snaps to these */
  flats: number[]
}

/** One hill: center c, height a, width w */
const hill = (a: number, c: number, w: number): [Fn, Fn] => {
  const f: Fn = x => a * Math.exp(-(((x - c) / w) ** 2))
  return [f, x => (-2 * (x - c) / w ** 2) * f(x)]
}
const [left, dLeft] = hill(1.5, -2.3, 0.75)
const [right, dRight] = hill(2.2, 1.2, 0.95)

const raw: Record<TerrainId, Omit<Terrain, 'flats'>> = {
  hills: {
    f: x => 0.4 + left(x) + right(x),
    df: x => dLeft(x) + dRight(x),
    tex: '', dtex: '', note: '',
    range: [-3, 3], view: [-3.3, 3.3, -0.9, 3.5], slopes: [-2.5, 2.5], start: 0.15,
  },
  square: {
    f: x => x * x,
    df: x => 2 * x,
    tex: 'x^2', dtex: '2x',
    note: say('The hill curves, but its slope graph is a straight line.', '雪坡是弯的，斜率图却是一条直线。'),
    range: [-1.75, 1.75], view: [-2.2, 2.2, -0.6, 4.4], slopes: [-4.4, 4.4], start: -1.2,
  },
  double: {
    f: x => x ** 4 / 4 - x * x,
    df: x => x ** 3 - 2 * x,
    tex: '\\tfrac14x^4-x^2', dtex: 'x^3-2x',
    note: say('One peak and two valleys. At all three, the slope graph crosses 0.', '一个坡顶，两个坡底。这三个地方，斜率图都正好穿过 0。'),
    range: [-2, 2], view: [-2.5, 2.5, -1.6, 1.5], slopes: [-4.6, 4.6], start: -0.8,
  },
  sine: {
    f: Math.sin,
    df: Math.cos,
    tex: '\\sin x', dtex: '\\cos x',
    note: say('The slope graph is a wave of the same shape, shifted to the left.', '斜率图还是一条波浪，形状一样，只是整体往左挪了一段。'),
    range: [-3.3, 3.3], view: [-3.5, 3.5, -1.6, 2.1], slopes: [-1.6, 1.6], start: 0,
  },
  exp: {
    f: Math.exp,
    df: Math.exp,
    tex: 'e^x', dtex: 'e^x',
    note: say('The slope graph matches the hill exactly: it is always as steep as it is high.', '斜率图和雪坡一模一样：坡有多高，就有多陡。'),
    range: [-2.6, 1.3], view: [-2.9, 1.9, -0.6, 4.6], slopes: [-0.7, 4.2], start: 0,
  },
  abs: {
    f: Math.abs,
    df: Math.sign,
    tex: '|x|', dtex: '\\begin{cases}-1&x<0\\\\1&x>0\\end{cases}',
    note: say('Drag the rider to the sharp corner at the bottom and watch the board.', '把人拖到最下面的尖角上，看看板子会怎么样。'),
    range: [-2.4, 2.4], view: [-2.8, 2.8, -0.8, 3.3], slopes: [-1.7, 1.7], start: -1.4,
  },
}

function zeros(f: Fn, [lo, hi]: [number, number]) {
  const found: number[] = []
  const n = 400
  for (let i = 0; i < n; i++) {
    let a = lo + ((hi - lo) * i) / n
    let b = lo + ((hi - lo) * (i + 1)) / n
    if (f(a) * f(b) > 0) continue
    for (let j = 0; j < 50; j++) {
      const c = (a + b) / 2
      if (f(a) * f(c) <= 0) b = c
      else a = c
    }
    if (!found.some(z => Math.abs(z - b) < 1e-6)) found.push(b)
  }
  return found
}

export const ids = Object.keys(raw) as TerrainId[]

export const terrains = Object.fromEntries(
  ids.map(id => [id, { ...raw[id], flats: id === 'abs' ? [] : zeros(raw[id].df, raw[id].range) }]),
) as Record<TerrainId, Terrain>

/**
 * The whole picture is these numbers, and animating it just means easing them.
 * Names starting with w_ say how much of each hill to mix in: trade one for another and the hill morphs by itself.
 */
export type Scene = {
  x: number
  /** Distance to the flag as log10, so every stage from 1 down to 0.001 stays visible */
  logH: number
  logZoom: number
  x0: number; x1: number; y0: number; y1: number
  s0: number; s1: number
  /** All from 0 to 1: how visible the slope graph, flag, one-square triangle and axis numbers are, and how much of the slope curve is drawn */
  split: number; flag: number; gauge: number; labels: number; trace: number
} & Record<`w_${TerrainId}`, number>

/** The flag starts 1 square away: log10(1) */
export const FAR = 0

/** What the picture should look like on a given hill */
export function place(id: TerrainId, extra: Partial<Scene> = {}): Scene {
  const { start, view: [x0, x1, y0, y1], slopes: [s0, s1] } = terrains[id]
  const weights = Object.fromEntries(ids.map(k => [`w_${k}`, k === id ? 1 : 0])) as Record<`w_${TerrainId}`, number>
  return {
    x: start, logH: FAR, logZoom: 0, x0, x1, y0, y1, s0, s1,
    split: 0, flag: 0, gauge: 0, labels: 1, trace: 0, ...weights, ...extra,
  }
}

/** The current hill, possibly halfway through a morph, and its slope */
export function blend(s: Scene): { f: Fn; df: Fn } {
  const on = ids.filter(id => s[`w_${id}`] > 1e-4)
  return {
    f: x => on.reduce((sum, id) => sum + s[`w_${id}`] * raw[id].f(x), 0),
    df: x => on.reduce((sum, id) => sum + s[`w_${id}`] * raw[id].df(x), 0),
  }
}
