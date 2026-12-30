// The birthday paradox: every balloon is a party. Guests come in one by one, and when two of them share a birthday
// the balloon bursts. By guest 23, half of the wall is gone
import { ramp } from '../lib/gl.js'

const TAU = Math.PI * 2
const DAYS = 365
const MOST = 80 // the most guests at one party
const INK = '#2d0a5e'
const H = 1 / 120 // the picture moves in steps this small

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const css = ([r, g, b], a = 1) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`

/* ---- Birthdays ---- */

const apart = (a, b) => Math.min(Math.abs(a - b), DAYS - Math.abs(a - b))

/** One party with random birthdays. any[n]: how many days apart the two closest birthdays are among the first n guests.
 * me[n]: the same for whoever comes closest to the first guest, which is you. 0 is a match */
export function party(dice = Math.random) {
  const days = Array.from({ length: MOST }, () => Math.floor(dice() * DAYS))
  const any = [DAYS, DAYS]
  const me = [DAYS, DAYS]
  for (let n = 2; n <= MOST; n++) {
    any[n] = any[n - 1]
    for (let k = 0; k < n - 1; k++) any[n] = Math.min(any[n], apart(days[k], days[n - 1]))
    me[n] = Math.min(me[n - 1], apart(days[0], days[n - 1]))
  }
  return { days, any, me }
}

/* ---- The wall ---- */

/** Pack w × h with balloons of all sizes: scatter them, then let them push each other apart. The short side counts as 1 */
function pack(w, h) {
  let seed = 11
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const wall = []
  for (let room = (w * h - 0.1) * 0.9; room > 0;) {
    const q = dice()
    const r = (q < 0.1 ? 0.062 : q < 0.42 ? 0.041 : 0.026) * (0.9 + dice() * 0.25)
    wall.push({ x: dice() * w, y: dice() * h, r })
    room -= Math.PI * r * r
  }
  const corner = 0.28 // rounded corners
  for (let round = 0; round < 240; round++) {
    for (const [i, a] of wall.entries()) {
      for (let j = 0; j < i; j++) {
        const b = wall[j]
        const [dx, dy, near] = [a.x - b.x, a.y - b.y, a.r + b.r]
        if (Math.abs(dx) > near || Math.abs(dy) > near) continue
        const d = Math.hypot(dx, dy) || 1e-6
        const push = (near - d) / d
        if (push <= 0) continue
        const share = b.r ** 2 / (a.r ** 2 + b.r ** 2) // the smaller one gives way
        a.x += dx * push * share
        a.y += dy * push * share
        b.x -= dx * push * (1 - share)
        b.y -= dy * push * (1 - share)
      }
      const [cx, cy] = [clamp(a.x, corner, w - corner), clamp(a.y, corner, h - corner)]
      const far = Math.hypot(a.x - cx, a.y - cy)
      if (far <= corner - a.r) continue
      a.x = cx + ((a.x - cx) / far) * (corner - a.r)
      a.y = cy + ((a.y - cy) / far) * (corner - a.r)
    }
  }
  return wall.sort((a, b) => a.y - b.y) // lower ones in front
}

/* ---- How to paint it. A balloon has radius 1 and its center at the origin ---- */

const SKIN = new Path2D('M0 -1.05C.62 -1.05 1 -.6 1 -.02C1 .56 .52 .93 .1 1.12Q0 1.16 -.1 1.12C-.52 .93 -1 .56 -1 -.02C-1 -.6 -.62 -1.05 0 -1.05Z')
const KNOT = new Path2D('M-.09 1.1C-.09 1.17 -.15 1.22 -.19 1.28C-.1 1.34 .1 1.34 .19 1.28C.15 1.22 .09 1.17 .09 1.1Z')
const PANE = new Path2D('M-.68 -.27C-.67 -.56 -.5 -.78 -.25 -.87C-.15 -.9 -.09 -.82 -.13 -.74C-.2 -.57 -.36 -.39 -.55 -.23C-.62 -.17 -.68 -.19 -.68 -.27Z')
const SCRAP = new Path2D('M-.7 -.3Q0 -.9 .8 -.2Q.2 0 .1 .8Q-.3 .2 -.7 -.3Z')
const star = spikes => new Path2D(Array.from({ length: spikes * 2 }, (_, k) => {
  const [a, r] = [(k / spikes / 2) * TAU, k % 2 ? 0.74 : 1 + 0.12 * Math.sin(k * 2.4)]
  return `${k ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}`
}).join('') + 'Z')
const [POP, BUBBLE] = [star(11), star(17)]
const HALF = 1.42 // half the width of a stamp

/** The closer the two closest birthdays, the redder the balloon. A lit side and a dim side */
const lit = ramp(['#fff6f2', '#ffc6d6', '#ff80ab', '#ff3f7a', '#ff1a48'])
const dim = ramp(['#ff9dbb', '#f8709d', '#e2437f', '#cf1055', '#b8003a'])
const warmth = gap => 1 - Math.min(1, Math.log(Math.max(1, gap)) / Math.log(40))

/** Fill a shape with a gradient. stops: [position, color, position, color, …] */
function shade(x, shape, gradient, ...stops) {
  for (let i = 0; i < stops.length; i += 2) gradient.addColorStop(stops[i], stops[i + 1])
  x.fillStyle = gradient
  x.fill(shape)
}

function skin(x, heat) {
  const [light, dark] = [lit(heat), dim(heat)]
  shade(x, SKIN, x.createRadialGradient(-0.25, -0.34, 0, -0.08, -0.12, 1.2), 0, css(light.map(v => v + (1 - v) * 0.35)), 0.42, css(light), 0.95, css(dark))
  shade(x, SKIN, x.createRadialGradient(-0.3, -0.4, 1.05, -0.3, -0.4, 1.56), 0, 'rgb(255 150 50 / 0)', 1, 'rgb(255 150 50 / .7)') // light thrown back by the yellow wall
  shade(x, KNOT, x.createLinearGradient(0, 1.1, 0, 1.33), 0, css(dark.map(v => v * 0.75)), 0.6, css(light), 1, css(dark))
}

function gloss(x) {
  shade(x, SKIN, x.createRadialGradient(-0.36, -0.46, 0, -0.36, -0.46, 0.8), 0, 'rgb(255 255 255 / .42)', 1, 'rgb(255 255 255 / 0)')
  shade(x, PANE, x.createLinearGradient(-0.5, -0.85, -0.3, -0.25), 0, 'rgb(255 255 255 / .98)', 1, 'rgb(255 255 255 / .5)')
}

const BALL = new Path2D('M1.3 0A1.3 1.3 0 1 1 -1.3 0A1.3 1.3 0 1 1 1.3 0Z')
const bead = (x, color, light) => shade(x, BALL, x.createRadialGradient(-0.4, -0.5, 0.05, 0, 0, 1.3), 0, light, 0.5, color)
const shadow = x => shade(x, BALL, x.createRadialGradient(0, 0, 0.6, 0, 0, 1.3), 0, 'rgb(90 0 60 / .5)', 1, 'rgb(90 0 60 / 0)')

/** Paint it once on a small canvas, then use it like a stamp */
function stamp(size, draw, ...how) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x = c.getContext('2d')
  x.setTransform(size / 2 / HALF, 0, 0, size / 2 / HALF, size / 2, size / 2)
  draw(x, ...how)
  return c
}

/* ---- The scene ---- */

/** Left alone, it rests at 23, goes on to 57 where almost everything has burst, blows up a big one for all to see
 * (the leg without stay), then puts up a new wall */
const TOUR = [{ to: 23, pace: 5, stay: 4.6 }, { to: 57, pace: 8 }, { to: 1, pace: 50, stay: 0.4 }]
const LEVELS = 24

/** What is written on the stage */
export const words = {
  en: {
    guest: n => `Guest ${n}`, all: n => `${n} guests`,
    yours: 'shares your birthday', both: date => `both born ${date.toLocaleDateString('en', { month: 'long', day: 'numeric' })}`,
    alone: 'nobody shares yours', none: 'no two alike',
  },
  zh: {
    guest: n => `第 ${n} 位`, all: n => `${n} 位`,
    yours: '和你同一天生日', both: date => `两人都是 ${date.getMonth() + 1} 月 ${date.getDate()} 日`,
    alone: '没有一个和你同一天', none: '没有两人同一天',
  },
}

export const birthday = {
  defaults: { people: null, rule: 'any', words: words.en },
  create({ canvas, state, view, pointer, wake }) {
    const x = canvas.getContext('2d')
    const skins = Array.from({ length: LEVELS }, (_, i) => stamp(288, skin, i / (LEVELS - 1)))
    const [shine, dark] = [stamp(288, gloss), stamp(96, shadow)]
    const [guest, twin, you] = [stamp(48, bead, INK, '#8a5fd0'), stamp(64, bead, '#f70040', '#ffd0dc'), stamp(48, bead, '#fff', '#fff')]

    let [side, shape, wall, bits] = [1, 0, [], []]
    let now = state.now ?? 4 // which guest every party has got to, with decimals
    let [leg, rest, idle, clock, turn, rush, thump] = [0, 0, 0, 0, 0, 0, 0]
    let mine = null // the balloon being blown up by hand
    let note = null // what it says once it has burst
    setTimeout(() => wake(3)) // with animations turned off, show the moment when half of them are gone

    const fresh = b => Object.assign(b, { party: party(), late: 1 - Math.random() }) // late: guests do not walk in everywhere at the same moment
    /** Where guest k sits on the ring. When the rule changes to "you", the ring turns until you are at the bottom */
    const spot = (days, k, r) => {
      const a = ((days[k] - days[0] * turn) / DAYS - 0.25 + turn / 2) * TAU
      return [Math.cos(a) * r, Math.sin(a) * r]
    }
    /** Where a balloon is right now: where it is pinned, plus the shaking and a little breeze */
    const place = b => [b.u * view.w + b.x + Math.sin(view.t * 0.9 + b.v * 5) * side * 0.004, b.v * view.h + b.y + Math.cos(view.t * 1.1 + b.u * 7 + b.v * 4) * side * 0.005]

    function resize() {
      side = Math.min(view.w, view.h)
      const [w, h, edge] = [view.w / side, view.h / side, 0.03]
      if (Math.abs(w / h / shape - 1) < 0.1) return // nearly the same shape, so stretching it is enough
      shape = w / h
      const old = wall
      wall = pack(w - edge * 2, h - edge * 2).map((p, i) => {
        const b = { u: (p.x + edge) / w, v: (p.y + edge) / h, r: p.r, x: 0, y: 0, vx: 0, vy: 0, size: 1.1, grow: 0, doom: 0, age: 9, tilt: (Math.random() - 0.5) * 0.5, phase: Math.random() * TAU }
        old[i] ? Object.assign(b, { party: old[i].party, late: old[i].late }) : fresh(b)
        b.n = Math.floor(now + 1 - b.late)
        const gap = b.party[state.rule][b.n]
        return Object.assign(b, { gone: gap === 0, heat: warmth(gap) })
      })
    }

    /** Burst: scraps fly, the neighbors get a push */
    function bang(px, py, r, heat, pieces) {
      const flashes = bits.filter(p => !p.color).length // fewer flashes when many burst together, to spare people’s eyes
      if (flashes < 7) bits.push({ x: px, y: py, vx: 0, vy: 0, r: r * 1.25, a: Math.random() * TAU, spin: 0, left: 0.1 })
      for (let i = 0; i < pieces; i++) {
        const a = ((i + Math.random()) / pieces) * TAU
        const [dx, dy, fast] = [Math.cos(a) * r, Math.sin(a) * r, 3 + Math.random() * 6]
        const color = css(lit(heat).map(v => v * (0.68 + Math.random() * 0.32)))
        bits.push({ x: px + dx * 0.6, y: py + dy * 0.6, vx: dx * fast, vy: dy * fast - r * 2, r: r * (0.16 + Math.random() * 0.3), a, spin: (Math.random() - 0.5) * 18, color, left: 0.75 })
      }
      for (const b of wall) {
        const [qx, qy] = place(b)
        const d = Math.hypot(qx - px, qy - py)
        if (d < 1 || d > r * 5) continue
        const kick = Math.min(900, (r * r * 9) / (d + r)) / d
        b.vx += (qx - px) * kick
        b.vy += (qy - py) * kick
      }
    }

    function blow(auto) {
      const [px, py] = auto ? [view.w / 2, view.h / 2] : [pointer.x, pointer.y]
      mine = { auto, party: party(), n: 0, wait: 0, born: [], x: px, y: py, r: side * 0.04, grow: 0, doom: 0, heat: 0, lag: px, lean: 0, away: 0, spin: px < view.w / 2 ? 1 : -1 }
    }
    const tell = (m, big, small) => { note = { x: m.x, y: m.y, big, small, age: 0, auto: m.auto } }

    /** The balloon in the hand: guest after guest comes in, until two match */
    function puff(m) {
      if (m.away) { // let go too early, and it shoots off on its own air
        m.lean += (6 + 7 * Math.sin(m.away * 8)) * m.spin * H
        m.x += Math.sin(m.lean) * side * 1.5 * H
        m.y -= Math.cos(m.lean) * side * 1.5 * H
        m.r *= 1 - 2 * H
        if ((m.away += H) > 1.8) mine = null
        return
      }
      const gaps = m.party[state.rule]
      const [hx, hy] = m.auto ? [view.w / 2, view.h / 2 + m.r * 1.2] : [pointer.x, pointer.y] // the hand holds its neck
      m.lag += (hx - m.lag) * 9 * H
      const tight = Math.min(2.7, Math.max(0, 2.5 - hy / m.r) * 1.3) * (hx < view.w / 2 ? 1 : -1) // no room above, so it leans sideways
      m.lean += (tight + clamp((m.lag - hx) / m.r, -0.8, 0.8) + Math.sin(view.t * 1.3) * 0.05 - m.lean) * 9 * H
      m.x = hx + Math.sin(m.lean) * m.r * 1.28
      m.y = hy - Math.cos(m.lean) * m.r * 1.28
      m.grow += ((side * Math.min(0.31, 0.1 + m.n * 0.0078) * (m.doom ? 1.1 : 1) - m.r) * 240 - m.grow * 18) * H
      m.r += m.grow * H
      m.heat += (warmth(gaps[Math.max(1, m.n)]) - m.heat) * 9 * H
      if (m.doom) {
        if ((m.doom += H) < 0.6) return
        const date = new Date(2025, 0, m.party.days[m.n - 1] + 1)
        bang(m.x, m.y, m.r, 1, 34)
        tell(m, state.words.guest(m.n), state.rule === 'me' ? state.words.yours : state.words.both(date))
        mine = null
      } else if ((m.wait -= H) < 0) {
        if (m.n === MOST) {
          tell(m, state.words.all(MOST), state.rule === 'me' ? state.words.alone : state.words.none)
          return void (m.away = H)
        }
        m.born[m.n++] = view.t
        m.wait = Math.max(0.07, 0.2 - m.n * 0.006)
        m.grow += side * 0.12
        if (gaps[m.n] === 0) m.doom = H
      }
    }

    /** Which guest every party should have got to by now */
    function walk() {
      const busy = (mine && !mine.auto) || (note && !note.auto)
      if (state.people != null) { // someone moved the slider: do as it says, and carry on alone after a while
        now = Math.abs(state.people - now) < 0.02 ? state.people : now + clamp((state.people - now) * 7, -70, 70) * H
        if (busy || (idle += H) < 15) return
        state.people = null
        rest = 0
        leg = now < 23 ? 0 : now < 57 ? 1 : 2
      } else if (!busy) {
        const { to, pace, stay } = TOUR[leg]
        now += clamp(to - now, -50 * H, pace * Math.min(1, 0.3 + now / 12) * H) // slowly at first, so people can take in the full wall
        if (now !== to) return
        if (!rest && !stay) blow(true)
        rest += H
        if (stay ? rest < stay : mine || note) return
        rest = 0
        leg = (leg + 1) % TOUR.length
        if (leg === 2) wall.forEach(fresh)
      }
    }

    function step() {
      walk()
      const count = Math.ceil(now - 0.001)
      if (count !== state.now) thump = count === 23 ? 1 : 0.3
      state.now = count
      thump *= 1 - 6 * H
      rush *= 1 - H
      turn += ((state.rule === 'me' ? 1 : 0) - turn) * 5 * H

      const finger = mine ?? (pointer.over ? { x: pointer.x, y: pointer.y, r: side * 0.03 } : null)
      for (const b of wall) {
        const n = clamp(Math.floor(now + 1 - b.late), 1, MOST)
        if (n > b.n) b.grow += 0.8
        b.n = n
        b.age += H
        const gap = b.party[state.rule][n]
        const hit = gap === 0
        b.heat += (warmth(gap) - b.heat) * 9 * H
        const [px, py] = place(b)
        if (hit === b.gone) b.doom = 0
        else if ((b.doom += H) > (hit ? 0.14 : 0) + b.late * (0.2 + rush)) {
          if (hit) bang(px, py, b.r * side * b.size, b.heat, 8)
          Object.assign(b, { gone: hit, size: 0.05, grow: 0, doom: 0, age: 0 })
        }
        b.grow += ((1.1 + n * 0.006 + (hit ? Math.min(b.doom, 0.3) * 1.3 : 0) - b.size) * 300 - b.grow * 17) * H
        b.size += b.grow * H
        b.vx -= (b.x * 190 + b.vx * 5) * H
        b.vy -= (b.y * 190 + b.vy * 5) * H
        if (finger) { // make room for the balloon in the hand
          const d = Math.hypot(px - finger.x, py - finger.y) || 1
          const push = (Math.max(0, finger.r + b.r * side * b.size - d) / d) * 300 * H
          b.vx += (px - finger.x) * push
          b.vy += (py - finger.y) * push
        }
        b.x += b.vx * H
        b.y += b.vy * H
      }

      if (pointer.down && !mine && !note) blow(false)
      if (mine) puff(mine)
      if (note && (note.age += H) > 2.2) note = null
      for (const p of bits) {
        p.vx *= 1 - 3 * H
        p.vy += (p.color ? side * 1.1 - p.vy * 3 : 0) * H
        p.x += p.vx * H
        p.y += p.vy * H
        p.a += p.spin * H
        p.left -= H
      }
      bits = bits.filter(p => p.left > 0)
    }

    /** Move the origin to (px, py) and count the radius as 1 */
    const at = (px, py, r, a = 0) => {
      const [c, s] = [Math.cos(a) * r * view.dpr, Math.sin(a) * r * view.dpr]
      x.setTransform(c, s, -s, c, px * view.dpr, py * view.dpr)
    }
    const put = (image, px, py, r) => x.drawImage(image, px - r * HALF, py - r * HALF, r * HALF * 2, r * HALF * 2)
    function letters(text, size, px, py, color) {
      x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
      x.font = `900 ${size}px "Noto Serif SC", "Songti SC", serif`
      x.textAlign = 'center'
      x.fillStyle = color
      const m = x.measureText('8')
      x.fillText(text, px, py + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    }

    function drawMine({ party: { days }, n, born, x: px, y: py, r, heat, lean, doom, away }) {
      px += Math.sin(view.t * 90) * doom * side * 0.012
      at(px, py, r)
      put(dark, 0.06, 0.2, 1.08)
      at(px, py, r, lean)
      skin(x, heat)
      const age = k => (away ? 9 : view.t - born[k])
      const spots = Array.from({ length: n }, (_, k) => { // in through the neck, then on to their birthday
        const go = 1 - (1 - clamp(age(k) / 0.22, 0, 1)) ** 3
        const [a, b] = spot(days, k, 0.7 * go)
        return [a, b + 1.15 * (1 - go)]
      })
      x.lineCap = 'round'
      for (const [k, from] of spots.entries()) { // every new guest compares birthdays with everyone who is already there
        const news = clamp(1 - age(k) / 0.5, 0, 1)
        x.beginPath()
        for (const to of spots.slice(0, state.rule === 'me' ? Math.min(k, 1) : k)) {
          x.moveTo(...from)
          x.lineTo(...to)
        }
        x.strokeStyle = `rgb(45 10 94 / ${0.24 + 0.7 * news})`
        x.lineWidth = (1.5 + news * 1.5) / r
        x.stroke()
      }
      for (const [a, b] of spots) put(guest, a, b, 0.04)
      if (n && turn > 0.5) put(you, ...spots[0], 0.06)
      shade(x, SKIN, x.createRadialGradient(0, 0, 0.16, 0, 0, 0.52), 0, css(lit(heat), 0.9), 1, css(lit(heat), 0)) // the lines fade in the middle, so the number stays readable
      gloss(x) // a stamp would be blurry at this size, so paint it directly
      if (doom) { // these are the two
        const [a, b] = spots[n - 1]
        x.beginPath()
        x.arc(a, b, 0.06 + 0.1 * Math.min(1, doom * 6), 0, TAU)
        x.fillStyle = '#fff'
        x.fill()
        put(twin, a - 0.055, b, 0.06)
        put(twin, a + 0.055, b, 0.06)
      }
      if (n) letters(n, r * 0.62, px, py, INK)
    }

    return {
      resize,
      press() { note = null; blow(false) },
      release() { if (mine && !mine.auto && !mine.doom) mine.away = H },
      set(patch) {
        if ('people' in patch) idle = 0
        if (!('rule' in patch)) return
        rush = 2 // spread the bursts, so that a whole wall does not flash at once
        leg = 0 // back to 23 and stay a little longer, to compare the two rules
        rest = -4
      },
      frame(dt) {
        for (clock += dt; clock > H; clock -= H) step()
        x.setTransform(1, 0, 0, 1, 0, 0)
        x.clearRect(0, 0, canvas.width, canvas.height)
        letters(state.now ?? Math.ceil(now), Math.min(view.w / 1.22, view.h * 1.2) * (1 + thump * 0.05), view.w / 2, view.h / 2, INK)

        for (const b of wall) { // where a balloon burst, the two who share a birthday stay behind
          if (!b.gone) continue
          at(...place(b), b.r * side * (1 - Math.exp(-b.age * 9)), b.tilt * 3 + Math.sin(view.t * 1.4 + b.phase) * 0.2)
          put(state.rule === 'me' ? you : twin, -0.17, 0, 0.18)
          put(twin, 0.17, 0, 0.18)
        }
        for (const b of wall) {
          if (b.gone || b.size < 0.02) continue
          const [px, py] = place(b)
          const r = b.r * side * b.size
          const { days } = b.party
          const dot = Math.max(0.075, 1.3 / r)
          at(px, py, r)
          put(dark, 0.08, 0.24, 1)
          at(px, py, r, b.tilt + Math.sin(view.t * 0.9 + b.phase) * 0.07 + b.x * 0.01)
          put(skins[Math.round(clamp(b.heat, 0, 1) * (LEVELS - 1))], 0, 0, 1)
          for (let k = 0; k < b.n; k++) put(guest, ...spot(days, k, 0.62), dot)
          if (turn > 0.02) put(you, ...spot(days, 0, 0.62), dot * 1.7 * turn)
          if (b.doom) put(twin, ...spot(days, b.n - 1, 0.62), dot * 2.6)
          put(shine, 0, 0, 1)
        }
        for (const p of bits) {
          at(p.x, p.y, p.r, p.a)
          if (p.color) x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.a * 1.7))) // tumbling
          x.globalAlpha = p.color ? Math.min(1, p.left * 3.3) : 1
          x.fillStyle = p.color ?? '#fff'
          x.fill(p.color ? SCRAP : POP)
        }
        x.globalAlpha = 1

        if (mine) drawMine(mine)
        if (!note) return
        const R = side * 0.27 * (1 - Math.exp(-note.age * 14) * Math.cos(note.age * 24)) * clamp((2.2 - note.age) * 8, 0, 1)
        if (R < 1) return
        const [px, py] = [clamp(note.x, side * 0.28, view.w - side * 0.28), clamp(note.y, side * 0.28, view.h - side * 0.28)]
        at(px, py, R, -0.08)
        x.fillStyle = '#fff'
        x.fill(BUBBLE)
        letters(note.big, R * 0.38, px, py - R * 0.14, '#f70040')
        letters(note.small, R * 0.155, px, py + R * 0.24, INK)
      },
    }
  },
}

/* ---- The facts, if every day is equally likely and nobody was born on 29 February ---- */

/** The chance that two of n people share a birthday */
const shared = n => 1 - Array.from({ length: n }, (_, i) => 1 - i / DAYS).reduce((a, b) => a * b, 1)
/** The chance that among n people, you included, someone shares yours */
const yours = n => 1 - (1 - 1 / DAYS) ** (n - 1)
const near = (a, b, off) => Math.abs(a - b) < off

export const facts = [
  ['among 23 people, two share a birthday with a chance of 50.7 %', () => near(shared(23), 0.507, 5e-4)],
  ['22 people are not enough for an even chance, 23 are', () => shared(22) < 0.5 && shared(23) > 0.5],
  ['23 people make 253 pairs', () => (23 * 22) / 2 === 253],
  ['at 57 people about one balloon in a hundred is left', () => near(shared(57), 0.99, 5e-4)],
  ['that one of 23 people shares yours has a chance of only 6 %', () => near(yours(23), 0.06, 0.005)],
  ['the parties on the stage really burst that often: of 4,000 random ones about half are gone at guest 23', () => {
    const all = Array.from({ length: 4000 }, () => party())
    const burst = rule => all.filter(p => p[rule][23] === 0).length / all.length
    return near(burst('any'), shared(23), 0.03) && near(burst('me'), yours(23), 0.02)
  }],
]
