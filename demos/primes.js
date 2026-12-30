// Wind the whole numbers into a funnel, ball by ball. Black balls are primes, and the numbers grow towards the middle.
// With 29 or 31 balls to a turn, black ones are everywhere. With exactly 30, 22 lanes are empty from end to end,
// and every black ball stands in one of the other 8
const TAU = Math.PI * 2
const LIMIT = 300000
const [GROUND, DARK] = ['#ffc800', '#1d1208']
const [FEWEST, MOST] = [6, 60]

/** The sieve of Eratosthenes: up to limit, 1 for primes and 0 for the rest */
export function sieve(limit) {
  const on = new Uint8Array(limit + 1).fill(1, 2)
  for (let i = 2; i * i <= limit; i++) if (on[i]) for (let j = i * i; j <= limit; j += i) on[j] = 0
  return on
}

/** For comparison: chance decides about every number, and as many turn black as there are primes */
export function toss(limit) {
  const on = new Uint8Array(limit + 1)
  let s = 11
  for (let n = 3; n <= limit; n++) {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    on[n] = ((t ^ (t >>> 14)) >>> 0) / 4294967296 < 1 / Math.log(n) ? 1 : 0
  }
  return on
}

/** Which lanes have no black ball at all, looking inwards over some rows. The first turn does not count, since 2, 3 and 5 are primes themselves */
export function emptyLanes(on, turn, from = 0, rows = 60) {
  const empty = new Uint8Array(turn).fill(1)
  const start = Math.max(turn, Math.floor(from))
  for (let n = start + 1; n <= start + rows * turn; n++) if (on[n]) empty[n % turn] = 0
  return empty
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = t => t * t * (3 - 2 * t)
const wrap = a => a - TAU * Math.round(a / TAU)

/** The same stamp in several sizes. A large one squeezed very small would flicker */
const stamp = (sizes, paint) => sizes.map(S => {
  const c = document.createElement('canvas')
  paint(c, S, () => c.getContext('2d'))
  return c
})
const fitting = (stamps, pixels) => stamps.findLast(c => c.height >= pixels) ?? stamps[0]

/** A shiny ball with its shadow. The ball takes up eight tenths of the stamp */
const ball = ([light, body, shade, edge], spot) => stamp([360, 180, 90, 45, 22], (c, S, brush) => {
  c.width = c.height = S
  const [x, m, R] = [brush(), S / 2, S * 0.4]
  const disc = (color, r, dx = 0, dy = 0) => { x.fillStyle = color; x.beginPath(); x.arc(m + dx, m + dy, r, 0, TAU); x.fill() }
  x.shadowColor = 'rgb(80 30 0 / .55)'
  x.shadowBlur = S * 0.07
  x.shadowOffsetX = S * 0.018
  x.shadowOffsetY = S * 0.045
  disc(body, R)
  x.shadowColor = 'transparent'
  const round = x.createRadialGradient(m - R * 0.36, m - R * 0.44, R * 0.05, m, m, R)
  for (const [at, color] of [[0, light], [0.42, body], [0.82, shade], [1, edge]]) round.addColorStop(at, color)
  disc(round, R)
  if (spot) disc(spot, R * 0.6)
  const [gx, gy] = [-R * 0.42, -R * 0.56]
  const gloss = x.createRadialGradient(m + gx, m + gy, 0, m + gx, m + gy, R * 0.42)
  for (const [at, alpha] of [[0, 0.95], [0.35, 0.5], [1, 0]]) gloss.addColorStop(at, `rgb(255 255 255 / ${alpha})`)
  disc(gloss, R * 0.42, gx, gy)
})

/** The ten digits in a row, each 0.6 times as wide as it is high */
const digits = color => stamp([140, 70, 35, 18], (c, S, brush) => {
  c.width = S * 6
  c.height = S
  const x = brush()
  x.font = `700 ${S}px "Helvetica Neue", Arial, sans-serif`
  x.textAlign = 'center'
  x.fillStyle = color
  for (let i = 0; i < 10; i++) x.fillText(i, (i + 0.5) * S * 0.6, S * 0.86)
})

/** What it does when nobody touches it: [seconds to get there, balls to a turn, seconds to stay, back to 1 on the way?] */
const TOUR = [[2.8, 30, 6], [1.6, 31, 2.4], [1.6, 30, 2.6], [3.6, 36, 3.2], [4.4, 24, 3.2], [4.6, 12, 4.4, true], [3.4, 28.4, 0, true]]

export const primes = {
  /** turn left empty: it turns by itself */
  defaults: { turn: null, lit: 'primes' },
  create({ canvas, state, view, pointer, wake }) {
    const x = canvas.getContext('2d')
    const sets = { primes: sieve(LIMIT), random: toss(LIMIT) }
    const looks = [ // ordinary numbers and black ones: the ball, and the digits on it
      [ball(['#fff0a0', '#ffcd1c', '#eda200', '#c97a00']), digits('#b06c00')],
      [ball(['#6d5a4b', '#2a1a0e', '#140b04', '#050200'], '#fff7dc'), digits(DARK)],
    ]

    let now = 28.4 // balls to a turn, as drawn
    let rim = 0 // how far the outermost ball is from the middle. Every turn inwards is smaller by the same factor
    let base = null // which number the outermost ball carries
    let tilt = 0 // and in which direction it lies
    let [leg, clock, from, origin] = [0, 0, now, 0]
    let [goal, idle, patience] = [state.turn, 0, state.turn == null ? 0 : Infinity] // where the hand wants it, how long ago it let go, how long to wait before turning by itself
    let [locked, open, gone] = [0, 0, []] // the whole number it has settled on, for how long, and how empty each lane looks
    let held = null
    let rush = 0 // how fast a flick still carries. At most a third of a turn in one frame, more would be a blur
    let [on, before, swap] = [sets[state.lit], sets[state.lit], 9] // when the black balls change, they do so from the outside in
    let edge = '' // the side the words are on. Balls shrink towards it, so that none looks cut off
    let last = [0, 0]

    const side = () => Math.min(view.w, view.h)
    const depth = r => (Math.log(rim / r) * now * now) / TAU // how many balls lie between the outermost one and radius r
    const home = () => 1 - depth(side() * 0.42)
    const travel = to => { // move along the chain of balls, each keeps its direction
      to = clamp(to, home(), LIMIT * 0.9)
      tilt += (TAU * (to - base)) / now
      base = to
    }
    const polar = () => {
      const [dx, dy] = [pointer.x - view.w / 2, pointer.y - view.h / 2]
      return [Math.max(Math.hypot(dx, dy), side() * 0.1), Math.atan2(dy, dx)]
    }

    return {
      resize() {
        const r = Math.hypot(view.w, view.h) * 0.56
        const more = rim ? (Math.log(r / rim) * now * now) / TAU : 0
        rim = r
        if (base === null) [base, tilt] = [home(), (TAU * home()) / now - TAU / 4] // 1 starts at the very top
        base += more
        tilt += (TAU * more) / now
        const box = canvas.getBoundingClientRect()
        edge = !pointer.hands ? '' : box.left > 9 ? 'left' : innerHeight - box.bottom > 9 ? 'bottom' : ''
      },
      set(patch) {
        if (patch.turn != null) [goal, idle, patience, state.turn] = [patch.turn, 0, Infinity, null] // chosen with the slider: stay there
        if (patch.lit) [before, on, swap, idle, goal, patience] = [on, sets[patch.lit], 0, 0, goal ?? 30, Math.max(patience, 12)]
        wake?.(3)
      },
      press() {
        const [r, a] = polar()
        held = { n: base + depth(r), r, a, turn: now, speed: 0, rush: 0, grip: 0.07 }
        rush = 0
      },
      release() {
        goal = clamp(Math.round(held.turn + held.speed * 0.2), FEWEST, MOST)
        ;[rush, held, idle, patience] = [clamp(held.rush, -120 / now, 120 / now), null, 0, 12]
        wake?.(3)
      },
      frame(dt) {
        const ease = speed => 1 - Math.exp(-dt * speed)
        let there = false
        if (pointer.over && !pointer.hands) [goal, idle, patience] = [Math.round(27 + (6 * pointer.x) / view.w), 0, 2]
        if (held) { // the ball under the finger stays under it: around the middle is a twist, outwards is flying in
          const [r, a] = polar()
          const turn = clamp(1 / (1 / held.turn + wrap(a - held.a) / (TAU * Math.max(held.n - base, now * 1.2))), FEWEST, MOST)
          held.speed += ((turn - held.turn) / dt - held.speed) * ease(12)
          held.rush += (Math.log(r / held.r) / dt - held.rush) * ease(12)
          Object.assign(held, { r, a, turn })
          const whole = Math.round(turn)
          goal = Math.abs(turn - whole) < held.grip ? whole : turn // near a whole number it snaps in, and takes a little force to get out again
          held.grip = goal === whole ? 0.22 : 0.07
          now += (goal - now) * ease(25)
          travel(held.n - depth(r))
          there = goal === whole
        } else if (goal !== null) {
          now += (goal - now) * ease(6)
          there = true
          idle = pointer.over && Math.hypot(pointer.x - last[0], pointer.y - last[1]) > 1 ? 0 : idle + dt
          if (idle > patience) [goal, leg, clock, from] = [null, 0, 0, now]
        }
        if (goal === null) {
          if (clock > TOUR[leg][0] + TOUR[leg][2]) [from, leg, clock] = [TOUR[leg][1], (leg + 1) % TOUR.length, 0]
          const [go, to, stay, back] = TOUR[leg]
          if (clock === 0) origin = Math.min(base, home() + 2000)
          clock += dt
          const k = smooth(clamp(clock / go))
          now = k === 1 ? to : from + (to - from) * k
          if (back) travel(origin + (home() - origin) * k)
          there = now === to && stay > 0
        } else if (there) {
          if (Math.abs(goal - now) < 0.004) now = goal
          there = now === goal
        }
        last = [pointer.x, pointer.y]
        const whole = Math.round(goal ?? TOUR[leg][1])
        const gap = TAU / now
        rush *= 1 - ease(0.9)
        travel(base + (held || (goal === null && TOUR[leg][3]) ? 0 : (dt * (0.095 + rush) * now) / gap)) // always drifting inwards
        if (!held) tilt += wrap((TAU * base) / whole - TAU / 4 - tilt) * ease(3.5 * (1 - clamp(Math.abs(now - whole) / 0.7))) // bring the last ball of every turn to the top, so that left mirrors right

        // once it has settled, lanes without a black ball cave in from the outside
        if (there && open === 0) [locked, gone] = [whole, new Float32Array(whole)]
        open = clamp(open + (there && locked === whole ? dt : -dt * 3), 0, 1.6)
        if (locked) emptyLanes(on, locked, base).forEach((empty, i) => { gone[i] += (empty - gone[i]) * ease(8) })
        Object.assign(state, { now, at: goal ?? now, used: there ? whole - emptyLanes(on, whole, base).reduce((a, b) => a + b, 0) : 0 }) // for the reading next to the slider
        swap += dt

        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.fillStyle = GROUND
        x.fillRect(0, 0, view.w, view.h)
        x.translate(view.w / 2, view.h / 2)
        const width = 2 * Math.sin(gap / 2) * 0.97
        for (let n = Math.floor(base + depth(2.2 / gap)), first = Math.max(1, Math.ceil(base)); n >= first; n--) { // from the depths outwards
          const u = ((n - base) * gap) / now
          const r = rim * Math.exp(-u)
          const a = tilt + (n - base) * gap
          const [px, py] = [Math.cos(a) * r, Math.sin(a) * r]
          const black = (swap > u * 0.2 ? on : before)[n]
          const wave = clamp((open - u * 0.17) / 0.42)
          let d = r * width * (black ? 1 + 0.1 * Math.sin(wave * Math.PI) : 1 - 0.64 * smooth(wave) * (gone[n % locked] ?? 0))
          if (edge) d *= smooth(clamp((edge === 'left' ? px + view.w / 2 : view.h / 2 - py) / (side() * 0.15)))
          if (d < 1 || Math.abs(px) - d > view.w / 2 || Math.abs(py) - d > view.h / 2) continue
          const [body, ink] = looks[black]
          x.drawImage(fitting(body, d * 1.25 * view.dpr), px - d * 0.625, py - d * 0.625, d * 1.25, d * 1.25)
          if (d < 11) continue
          const text = `${n}`
          const h = d * [0, 0.5, 0.44, 0.31, 0.24, 0.195, 0.165][text.length]
          const type = fitting(ink, h * view.dpr)
          for (let i = 0; i < text.length; i++) x.drawImage(type, text[i] * type.height * 0.6, 0, type.height * 0.6, type.height, px + (i - text.length / 2) * h * 0.57 - h * 0.015, py - h * 0.5, h * 0.6, h)
        }
        const fog = x.createRadialGradient(0, 0, 0, 0, 0, side() * 0.09)
        fog.addColorStop(0, GROUND)
        fog.addColorStop(1, `${GROUND}00`)
        x.fillStyle = fog
        x.fillRect(-view.w / 2, -view.h / 2, view.w, view.h)
      },
    }
  },
}

let million = null
const empties = turn => emptyLanes(million ??= sieve(1000000), turn, 0, Math.floor(1000000 / turn) - 1).reduce((a, b) => a + b, 0)
export const facts = [
  ['with 30 to a turn, all primes up to a million except 2, 3 and 5 stand in 8 lanes', () => empties(30) === 22 && sieve(30).join('') === '0011010100010100010100010000010'],
  ['with 29 or 31, only one lane is empty', () => empties(29) === 1 && empties(31) === 1],
  ['from 6 to 59 to a turn, no other number empties as large a share of the lanes as 30', () => Array.from({ length: 54 }, (_, i) => i + 6).every(turn => turn === 30 || empties(turn) / turn < 22 / 30)],
]
