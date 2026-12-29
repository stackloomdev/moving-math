import { Mafs, Plot, useMovable } from 'mafs'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { say } from '../lang'
import { blend, terrains, type Scene, type TerrainId } from './terrains'

type Size = { w: number; h: number }
type XY = [number, number]
type View = Size & { x0: number; x1: number; y0: number; y1: number; sx: number; sy: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const px = (v: View, x: number) => (x - v.x0) * v.sx
const py = (v: View, y: number) => (v.y1 - y) * v.sy
/** The direction of a slope. On screen, y points down */
const along = (slope: number): XY => [1 / Math.hypot(1, slope), -slope / Math.hypot(1, slope)]

export function fmt(v: number, digits = 2) {
  const s = v.toFixed(digits)
  return +s === 0 ? s.replace('-', '') : s.replace('-', '−')
}

/** The camera: contain the area the scene asks for, and home in on the rider's feet while zooming */
function camera(s: Scene, { w, h }: Size): View & { base: number } {
  const y = blend(s).f(s.x)
  const base = Math.min(w / (s.x1 - s.x0), h / (s.y1 - s.y0))
  const zoom = 10 ** s.logZoom
  const cx = s.x + ((s.x0 + s.x1) / 2 - s.x) / zoom
  const cy = y + ((s.y0 + s.y1) / 2 - y) / zoom
  const scale = base * zoom
  const [rx, ry] = [w / 2 / scale, h / 2 / scale]
  return { w, h, base, sx: scale, sy: scale, x0: cx - rx, x1: cx + rx, y0: cy - ry, y1: cy + ry }
}

/** How many pixels separate the board's line and the hill where the line leaves the picture (uphill only) */
export function edgeGap(s: Scene, size: Size) {
  const { f, df } = blend(s)
  const v = camera(s, size)
  const [y, m] = [f(s.x), df(s.x)]
  const edge = Math.min(v.x1, s.x + (v.y1 - y) / m)
  return Math.abs(f(edge) - y - m * (edge - s.x)) * v.sy
}

/** Mafs moves its origin with the coordinates. This layer uses plain screen pixels with 0,0 at the top left, so nothing jitters at 1000× */
const Pixels = ({ v, children }: { v: View; children: ReactNode }) => (
  <g transform={`translate(${v.x0 * v.sx} ${-v.y1 * v.sy})`}>{children}</g>
)

const RIDGE = [0, .56, .12, .45, .22, .52, .36, .36, .48, .5, .6, .42, .72, .54, .86, .4, 1, .52]

function Sky({ v, fade }: { v: View; fade: number }) {
  let ridge = ''
  for (let i = 0; i < RIDGE.length; i += 2) ridge += `${i ? 'L' : 'M'}${RIDGE[i] * v.w} ${RIDGE[i + 1] * v.h}`
  return (
    <>
      <rect width={v.w} height={v.h} fill="var(--sky)" />
      <g opacity={fade}>
        <circle cx={v.w * 0.37} cy={v.h * 0.24} r={Math.min(v.w, v.h) * 0.12} fill="var(--sun)" />
        <path d={`${ridge}V${v.h + 20}H0Z`} fill="var(--far)" stroke="var(--far)" strokeWidth={24} strokeLinejoin="round" />
      </g>
    </>
  )
}

function Ground({ f, v }: { f: (x: number) => number; v: View }) {
  const at: number[] = []
  for (let p = -12; p <= v.w + 12; p += 3) at.push(p)
  const origin = px(v, 0) // always sample the corner, or it gets rounded off
  if (origin > 0 && origin < v.w) at.push(origin)
  at.sort((a, b) => a - b)
  const line = 'M' + at.map(p => `${p.toFixed(2)} ${clamp(py(v, f(v.x0 + p / v.sx)), -80, v.h + 80).toFixed(2)}`).join('L')
  const body = `${line}V${v.h + 90}H-12Z`
  return (
    <>
      <path d={body} fill="var(--crust)" />
      <path d={body} fill="var(--snow)" transform="translate(0 13)" />
      <path d={line} fill="none" stroke="var(--edge)" strokeWidth={3} strokeLinejoin="round" />
    </>
  )
}

/** The smallest round step that is at least min: 1, 2, 5, 10… */
function nice(min: number) {
  const p = 10 ** Math.floor(Math.log10(min))
  return p * ([1, 2, 5].find(n => n * p >= min * 0.999) ?? 10)
}

function Grid({ v, labels, xLabels = true, xGap, yGap }: { v: View; labels: number; xLabels?: boolean; xGap: number; yGap: number }) {
  const ticks = (lo: number, hi: number, scale: number, gap: number) => {
    const d = nice(gap / scale)
    const digits = Math.max(0, -Math.floor(Math.log10(d) + 1e-9))
    const out: { n: number; text: string }[] = []
    for (let i = Math.ceil(lo / d); i <= hi / d; i++) out.push({ n: i * d, text: fmt(i * d, digits) })
    return out
  }
  return (
    <g className="grid">
      {ticks(v.x0, v.x1, v.sx, xGap).map(({ n, text }) => (
        <g key={text}>
          <line x1={px(v, n)} x2={px(v, n)} y1={0} y2={v.h} className={n === 0 ? 'axis' : ''} />
          {xLabels && px(v, n) > 26 && px(v, n) < v.w - 20 && <text x={px(v, n) + 5} y={v.h - 8} opacity={labels}>{text}</text>}
        </g>
      ))}
      {ticks(v.y0, v.y1, v.sy, yGap).map(({ n, text }) => (
        <g key={text}>
          <line y1={py(v, n)} y2={py(v, n)} x1={0} x2={v.w} className={n === 0 ? 'axis' : ''} />
          {py(v, n) > 20 && py(v, n) < v.h - 24 && <text x={8} y={py(v, n) - 5} opacity={labels}>{text}</text>}
        </g>
      ))}
    </g>
  )
}

/** Keep the page from scrolling while a finger drags the rider or the flag, in case a browser ignores touch-action on SVG elements */
function useHoldScroll(ref: RefObject<SVGGElement>) {
  useEffect(() => {
    const el = ref.current
    const hold = (e: TouchEvent) => e.preventDefault()
    el?.addEventListener('touchstart', hold, { passive: false })
    return () => el?.removeEventListener('touchstart', hold)
  }, [ref])
}

type RiderProps = {
  x: number; y: number; at: XY; slope: number; corner: boolean; size: number; facing: number
  f: (x: number) => number
  ride?: Ride
}

function Rider({ x, y, at, slope, corner, size, facing, f, ride }: RiderProps) {
  const ref = useRef<SVGGElement>(null)
  useHoldScroll(ref)
  const { dragging } = useMovable({
    gestureTarget: ref,
    point: [x, y],
    constrain: ([to]) => {
      const next = ride ? ride.snap(to) : x
      return [next, f(next)]
    },
    onMove: ([to]) => ride?.go(to),
  })
  const tilt = (-Math.atan(slope) * 180) / Math.PI
  return (
    <g ref={ref} className={`grab ${dragging ? 'held' : ''}`} transform={`translate(${at[0]} ${at[1] - 1.5}) scale(${size})`}
      style={{ pointerEvents: ride ? 'auto' : 'none' }} tabIndex={ride ? 0 : -1}
      role="slider" aria-label={say('Snowboarder. Move with the left and right arrow keys', '滑雪的人，左右方向键移动')} aria-valuenow={+x.toFixed(2)}
      aria-valuemin={ride?.range[0] ?? x} aria-valuemax={ride?.range[1] ?? x} aria-disabled={!ride}
      aria-valuetext={corner ? say('On the corner, no slope', '在尖角上，没有斜率') : say(`Position ${fmt(x)}, slope ${fmt(slope)}`, `位置 ${fmt(x)}，斜率 ${fmt(slope)}`)}>
      <circle className="ring" cx={0} cy={-30} r={48} transform={`rotate(${tilt * 0.75})`} />
      <g transform={`rotate(${tilt})`}>
        <path className={corner ? 'board wobble' : 'board'} d="M-34 -9Q-31 -3 -23 -3H23Q31 -3 34 -9" />
      </g>
      <g transform={`rotate(${tilt * 0.75}) scale(${facing} 1)`} className="body">
        <path className="scarf" d="M2 -53Q-8 -57 -16 -51T-31 -52" />
        <path className="pants" d="M-12 -7L-13 -19L-3 -29M12 -7L13 -20L-1 -29" />
        <path className="sleeve" d="M3 -46L-11 -42L-20 -49" />
        <path className="jacket" d="M-2 -30Q1 -39 5 -47" />
        <path className="sleeve" d="M6 -46L18 -40L27 -45" />
        <circle className="glove" cx={-20.5} cy={-49.5} r={3.8} />
        <circle className="glove" cx={27.5} cy={-45.5} r={3.8} />
        <circle className="helmet" cx={8} cy={-60} r={9.5} />
        <rect className="goggles" x={8.5} y={-64} width={11} height={7} rx={3.2} />
      </g>
    </g>
  )
}

type FlagProps = { x: number; y: number; at: XY; size: number; opacity: number; f: (x: number) => number; plant?: Plant }

function Flag({ x, y, at, size, opacity, f, plant }: FlagProps) {
  const ref = useRef<SVGGElement>(null)
  useHoldScroll(ref)
  const { dragging } = useMovable({
    gestureTarget: ref,
    point: [x, y],
    // The hill is steep, so tracking only left and right would feel wrong. Use the point on the hill nearest to the finger
    constrain: ([tx, ty]) => {
      if (!plant) return [x, y]
      const [lo, hi] = plant.range
      let best = lo
      for (let i = 0; i <= 160; i++) {
        const c = lerp(lo, hi, i / 160)
        if (Math.hypot(c - tx, f(c) - ty) < Math.hypot(best - tx, f(best) - ty)) best = c
      }
      return [best, f(best)]
    },
    onMove: ([to]) => plant?.go(to),
  })
  return (
    <g ref={ref} className={`grab flag ${dragging ? 'held' : ''}`} opacity={opacity}
      transform={`translate(${at[0]} ${at[1]}) scale(${size})`}
      style={{ pointerEvents: plant ? 'auto' : 'none' }} tabIndex={plant ? 0 : -1}
      role="slider" aria-label={say('Flag. Move with the arrow keys', '旗子，方向键移动')} aria-valuenow={+x.toFixed(3)}
      aria-valuemin={plant?.range[0] ?? x} aria-valuemax={plant?.range[1] ?? x} aria-disabled={!plant} aria-valuetext={say(`Position ${fmt(x, 3)}`, `位置 ${fmt(x, 3)}`)}>
      <circle className="ring" cx={10} cy={-26} r={36} />
      <path className="pole" d="M0 0V-50" />
      <path className="cloth" d="M1 -51Q13 -53 30 -43Q14 -39 1 -30Z" />
    </g>
  )
}

function Tag({ at, side, kind, size, children }: { at: XY; side: 'left' | 'right' | 'center'; kind: string; size: Size; children: string }) {
  const width = [...children].reduce((n, c) => n + (c > '\u2fff' ? 15 : 8.6), 20)
  const x = at[0] - { left: width, center: width / 2, right: 0 }[side]
  return (
    <div className={`tag ${kind}`} aria-hidden="true"
      style={{ transform: `translate(${clamp(x, 6, size.w - width - 6)}px, ${clamp(at[1] - 15, 6, size.h - 36)}px)` }}>{children}</div>
  )
}

/** The rider can be dragged: range is how far, snap turns a finger position into an allowed one */
export type Ride = { range: [number, number]; snap: (x: number) => number; go: (x: number) => void }
/** The flag can be dragged: range is where it may be planted */
export type Plant = { range: [number, number]; go: (x: number) => void }

type Props = {
  s: Scene
  size: Size
  terrain: TerrainId
  boardTag: string
  ropeTag: string
  hint?: 'rider' | 'flag'
  ride?: Ride
  plant?: Plant
}

export function Stage({ s, size, terrain, boardTag, ropeTag, hint, ride, plant }: Props) {
  const facing = useRef({ x: s.x, dir: 1 })
  if (Math.abs(s.x - facing.current.x) > 0.02) facing.current = { x: s.x, dir: s.x > facing.current.x ? 1 : -1 }
  const dir = ride ? facing.current.dir : 1 // when locked in place, face the flag on the right
  if (!size.w) return null

  const { f, df } = blend(s)
  const low = Math.round(size.h * 0.4 * s.split) // height of the slope graph below
  const top = { w: size.w, h: size.h - low }
  const v = camera(s, top)
  const k = clamp(v.base / 72, 0.8, 1.6)
  const cell = v.base * 0.55 // unzoomed, one grid line per square

  const corner = terrain === 'abs' && s.x === 0
  const y = f(s.x)
  const m = corner ? 0 : df(s.x)
  const P: XY = [px(v, s.x), py(v, y)]
  const from = (o: XY, [ux, uy]: XY, d: number): XY => [o[0] + ux * d, o[1] + uy * d]
  const line = (a: XY, b: XY) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })

  // the line the board lies on: the tangent
  const u = along(m)
  const reach = lerp(Math.min(130 * k, top.h * 0.42), size.w + size.h, clamp(s.logZoom, 0, 1))

  // the rope: the secant
  const h = 10 ** s.logH
  const F: XY = [px(v, s.x + h), py(v, f(s.x + h))]
  const r = along((f(s.x + h) - y) / h)
  const len = Math.hypot(F[0] - P[0], F[1] - P[1])
  const roomy = clamp((F[0] - P[0] - 22) / 16, 0, 1) // too close to label

  const g = px(v, s.x + 1) // one square to the right

  const [r0, r1] = terrains[terrain].range
  const v2: View = { ...v, h: low, y0: s.s0, y1: s.s1, sy: low / (s.s1 - s.s0) }
  const dot: XY = [P[0], py(v2, m)]
  const upTo = lerp(r0, r1, s.trace)

  return (
    <>
      <Mafs width={top.w} height={top.h} viewBox={{ x: [v.x0, v.x1], y: [v.y0, v.y1], padding: 0 }} preserveAspectRatio={false} pan={false}>
        <Pixels v={v}>
          <Sky v={v} fade={1 - clamp(s.logZoom, 0, 1)} />
          <Ground f={f} v={v} />
          <Grid v={v} labels={s.labels} xGap={cell} yGap={cell} />

          <g opacity={s.gauge} className="gauge">
            <path d={`M${P[0]} ${P[1]}H${g}V${py(v, y + m)}`} />
          </g>
          {low > 0 && <line className="link" {...line(P, [P[0], top.h])} />}

          {corner
            ? [-1, 1].map(n => <line key={n} className="tangent maybe" {...line(from(P, along(n), -reach), from(P, along(n), reach))} />)
            : <line className="tangent" {...line(from(P, u, -reach), from(P, u, reach))} />}

          {s.flag > 0 && (
            <g opacity={s.flag} className="rope">
              <path className="run" d={`M${P[0]} ${P[1]}H${F[0]}V${F[1]}`} opacity={roomy} />
              <line className="beyond" {...line(from(P, r, -70 * k), from(F, r, 70 * k))} />
              <line {...line(P, F)} />
            </g>
          )}
          {s.flag > 0 && <Flag x={s.x + h} y={f(s.x + h)} at={F} size={k} opacity={s.flag} f={f} plant={plant} />}
          <Rider x={s.x} y={y} at={P} slope={m} corner={corner} size={k} facing={dir} f={f} ride={ride} />
        </Pixels>
      </Mafs>

      {low > 8 && (
        <Mafs width={size.w} height={low} viewBox={{ x: [v.x0, v.x1], y: [s.s0, s.s1], padding: 0 }} preserveAspectRatio={false} pan={false}>
          <Pixels v={v2}>
            <rect width={size.w} height={low} fill="var(--snow)" />
            <Grid v={v2} labels={1} xLabels={false} xGap={cell} yGap={30} />
            <line className="link" {...line([P[0], 0], dot)} />
            {!corner && <line className="amount" {...line([P[0], py(v2, 0)], dot)} />}
          </Pixels>
          {s.trace > 0.002 && (terrain === 'abs'
            ? <><Plot.OfX y={df} domain={[r0, -1e-6]} color="var(--board)" weight={3.5} /><Plot.OfX y={df} domain={[1e-6, r1]} color="var(--board)" weight={3.5} /></>
            : <Plot.OfX y={df} domain={[r0, upTo]} color="var(--board)" weight={3.5} />)}
          <Pixels v={v2}>
            {terrain === 'abs' && [-1, 1].map(n => <circle key={n} className="hole" cx={px(v2, 0)} cy={py(v2, n)} r={5} />)}
            {!corner && <circle className="dot" cx={dot[0]} cy={dot[1]} r={8} />}
          </Pixels>
        </Mafs>
      )}

      {low > 60 && <div className="caption" style={{ top: top.h + 8 }}>{say('Slope graph', '斜率图')}</div>}
      {s.gauge > 0.9 && Math.abs(m) > 0.12 && <Tag at={[(P[0] + g) / 2, P[1] + (m < 0 ? -14 : 18)]} side="center" kind="note" size={size}>{say('1 square', '1 格')}</Tag>}
      {s.flag > 0.9 && roomy > 0.5 && <>
        <Tag at={[P[0] + 12, P[1] + 20]} side="right" kind="note" size={size}>{say(`run ${fmt(h)}`, `往右 ${fmt(h)}`)}</Tag>
        <Tag at={[F[0] + 8, (P[1] + F[1]) / 2]} side="right" kind="note" size={size}>{say(`rise ${fmt(f(s.x + h) - y)}`, `升高 ${fmt(f(s.x + h) - y)}`)}</Tag>
      </>}
      {s.flag > 0.9 && ropeTag && <Tag at={from(from(P, r, Math.max(len / 2, 118 * k)), [r[1], -r[0]], 14)} side="left" kind="rope" size={top}>{ropeTag}</Tag>}
      <Tag at={s.flag > 0.5 ? from(P, u, -reach - 14) : from(P, u, Math.min(reach, top.h * 0.42) + 8)} side={s.flag > 0.5 ? 'center' : 'right'} kind="" size={top}>{boardTag}</Tag>
      {hint === 'rider' && <Tag at={from(P, [u[1], -u[0]], 84 * k)} side={m > 0 ? 'left' : 'right'} kind="hint" size={size}>{say('← drag me →', '← 拖我 →')}</Tag>}
      {hint === 'flag' && s.flag > 0.9 && <Tag at={[F[0] - 12, F[1] - 38 * k]} side="left" kind="hint" size={size}>{say('drag the flag', '拖动旗子')}</Tag>}
    </>
  )
}
