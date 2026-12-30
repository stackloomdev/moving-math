// PageRank: every marble is a visitor who clicks links at random. The crowd that piles up on a page is its rank.
// A marble wears the color of the page it came from, so one glance at a tower shows who feeds it
import { glContext, orbit, program, ramp, rgb } from '../lib/gl.js'

const TAU = Math.PI * 2
const PAGES = 13
const [GIANT, FRIEND, RIVAL] = [0, 1, 2] // the rest are nobodies: no page links to them
const BORED = 0.15
const [GROUND, INK] = ['#ffc400', '#1d1208']
/** All links as [from, to]. The giant has one. Every nobody links to the rival and to the giant */
const START = [[GIANT, FRIEND], [FRIEND, GIANT], [RIVAL, GIANT], ...Array.from({ length: PAGES - 3 }, (_, i) => [[i + 3, RIVAL], [i + 3, GIANT]]).flat()]

/** The rank itself, worked out by passing it along the links again and again */
export function ranking(links, bored = BORED) {
  const out = Array(PAGES).fill(0)
  for (const [from] of links) out[from]++
  let rank = Array(PAGES).fill(1 / PAGES)
  for (let k = 0; k < 2000; k++) {
    const next = Array(PAGES).fill(bored / PAGES)
    for (const [from, to] of links) next[to] += ((1 - bored) * rank[from]) / out[from]
    rank = rank.map((v, i) => (v + next[i]) / 2) // half a step at a time, or two pages that feed each other would swap forever
  }
  return rank
}

const COUNT = 6500
const [SMALL, WIDE, FLOOR] = [0.078, 0.7, 0.07] // radius of a marble, radius of a tower, thickness of a page
const RATE = 0.8 // clicks per visitor and second
const FOV = 0.7
// Where the towers stand, and how far each page is turned
const SPOTS = [
  [-2.45, -2.55, 0.05], [2.45, -2.45, -0.06], [0.05, 0.3, 0.03],
  [-1.0, 2.95, 0.06], [1.05, 3.05, -0.05], [3.05, 2.65, -0.1], [-3.0, 2.5, 0.1], [-2.15, 0.35, -0.05], [2.25, 0.35, 0.06],
  [-4.25, 0.05, 0.12], [4.35, 0.1, -0.1], [0.05, -4.1, 0.04], [-4.9, -3.6, -0.06],
]
const HUES = ['#1d2bff', '#ff2450', '#7b1fe0']
const TOUR = [FRIEND, 4, RIVAL, 7, FRIEND, 5]

/** Tightly packed places in a tower, from the first one filled to the last. It grows with a rounded top */
const PLACES = []
for (let k = 0; k < 110; k++) for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
  const [x, z] = [(i + j / 2 + (k % 2) / 2) * 2 * SMALL, (j * 0.866 + (k % 2) * 0.289) * 2 * SMALL]
  const r = Math.hypot(x, z) / WIDE
  if (r < 1) PLACES.push([x, FLOOR + SMALL * (1 + k * 1.633), z, k * 1.633 * SMALL + 0.4 * r * r + 1e-4 * i])
}
PLACES.sort((a, b) => a[3] - b[3])

const SHEET = `
uniform mat4 u_view; uniform vec3 u_spot[${PAGES}]; uniform float u_high; out vec2 v_p; flat out int v_i;
void main(){
  vec3 s=u_spot[gl_InstanceID]; v_i=gl_InstanceID;
  v_p=(vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.)*vec2(.92,1.36);
  vec2 p=v_p+vec2(0.,.42), t=vec2(cos(s.z),sin(s.z));
  gl_Position=u_view*vec4(s.x+t.x*p.x+t.y*p.y,u_high,s.y-t.y*p.x+t.x*p.y,1.);
}`
const PAPER = `
uniform sampler2D u_text; uniform vec3 u_paper, u_tint, u_bar[${PAGES}]; uniform int u_lit; uniform float u_side; in vec2 v_p; flat in int v_i; out vec4 o;
void main(){
  vec2 d=abs(v_p)-vec2(.74,1.18), t=vec2(v_p.x/1.6+.5,(v_p.y-.3)/.92);
  float s=length(max(d,0.))+min(max(d.x,d.y),0.)-.16, bar=smoothstep(-1.06,-1.08,v_p.y), dots=1.;
  vec3 c=texture(u_text,(vec2(v_i%4,v_i/4)+clamp(t,.01,.99))/4.).rgb*(v_i==u_lit?mix(u_paper,u_tint,.4):u_paper);
  for(int i=0;i<3;i++) dots=min(dots,length((v_p-vec2(-.7+.15*float(i),-1.2))*vec2(1.,.8))-.045);
  c=mix(c,mix(u_bar[v_i],vec3(1.),smoothstep(.01,-.01,dots)),bar);
  float a=.5-s/fwidth(s); if(a<=0.) discard;
  o=vec4(mix(c,u_paper,u_side),min(a,1.));
}`

const SHADOW = `
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_c; uniform mat4 u_view; uniform float u_px;
void main(){ gl_Position=u_view*vec4(a_p.x+a_p.y*.5,.07,a_p.z+a_p.y*.12,1.); gl_PointSize=a_p.w*u_px*1.3/gl_Position.w; if(a_p.w<.04||a_c.a<0.) gl_Position=vec4(2.,2.,2.,1.); }`
const DARK = `
uniform float u_flat; uniform vec3 u_shade; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; q.y/=u_flat; if(dot(q,q)>1.) discard; o=vec4(u_shade,1.); }`

const MARBLE = `
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_c; uniform mat4 u_view; uniform float u_px; out vec4 v_c;
void main(){ gl_Position=u_view*vec4(a_p.xyz,1.); gl_PointSize=a_p.w*u_px*1.06/gl_Position.w; v_c=abs(a_c); if(a_p.w<.04) gl_Position=vec4(2.,2.,2.,1.); }`
const GLOSS = `
in vec4 v_c; out vec4 o;
void main(){
  vec2 q=(gl_PointCoord*2.-1.)*vec2(1.06,-1.06); float r=length(q); vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
  float a=(1.-r)/fwidth(r)+.5; if(a<=0.) discard;
  float d=.5+.5*dot(n,normalize(vec3(-.55,.75,.5))), s=pow(max(dot(n,normalize(vec3(-.35,.5,.8))),0.),42.);
  o=vec4(v_c.rgb*(.22+.98*d*d)*v_c.a+s*.8+v_c.rgb*pow(1.-n.z,3.)*.25,min(a,1.));
}`

const [REST, FLY, SPILL, RISE, RAIN] = [0, 1, 2, 3, 4]
const smooth = t => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v) }

export const pagerank = {
  defaults: { bored: BORED },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true, stencil: true })
    const [sheet, shadow, marble] = [program(gl, SHEET, PAPER), program(gl, SHADOW, DARK), program(gl, MARBLE, GLOSS)]
    const many = ramp(['#ff3fae', '#ff9ddb', '#c3b1ee', '#79dfd0', '#00bfae', '#0fa35f', '#0b6b3f'])
    const colors = SPOTS.map((_, i) => (HUES[i] ? rgb(HUES[i]) : many((i - 3) / (PAGES - 4))))

    state.links ??= START.map(l => [...l])
    let clock = 0 // of the autopilot
    let held = -1
    let ropes = []
    const piles = SPOTS.map(() => [])
    const high = SPOTS.map(() => 0)
    const idle = SPOTS.map(() => Math.random()) // jumps that are due
    const share = ranking(state.links, state.bored)
    const lost = () => Math.floor(Math.random() * PAGES)

    const crowd = Array.from({ length: COUNT }, () => ({ mode: REST, u: 0, x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, size: 1, page: 0, rope: null, from: 0, was: 0 }))
    const land = (m, page) => { m.mode = REST; m.page = page; m.place = piles[page].length; piles[page].push(m) }
    function go(m, mode) {
      m.mode = mode
      m.u = 0;
      [m.sx, m.sy, m.sz] = [m.x, m.y, m.z]
      const [r, a] = [Math.sqrt(Math.random()), Math.random() * TAU];
      [m.a, m.b] = [r * Math.cos(a), r * Math.sin(a)]
    }

    const height = page => (piles[page].length ? PLACES[piles[page].length - 1][3] : 0) + FLOOR
    let leaders = [] // the two pages where most of the crowd will end up
    const aims = () => { leaders = ranking(state.links, state.bored).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(l => l[1]) }
    function tie() { // one rope per link
      const out = SPOTS.map((_, i) => state.links.filter(l => l[0] === i).length)
      ropes = state.links.map(([from, to], i) => ropes[i] ?? { aim: [SPOTS[to][0], height(to), SPOTS[to][1]], thick: 0, glow: 0, due: Math.random() })
      aims()
      ropes.forEach((r, i) => Object.assign(r, { from: state.links[i][0], to: state.links[i][1], part: 1 / out[state.links[i][0]] }))
    }

    // Everyone starts where the crowd would be after hours of clicking
    {
      let i = 0
      share.forEach((v, page) => { for (let n = Math.round(v * COUNT); n > 0 && i < COUNT; n--) land(crowd[i++], page) })
      while (i < COUNT) land(crowd[i++], lost())
      tie()
      for (let page = 0; page < PAGES; page++) {
        const feeders = ropes.filter(r => r.to === page).map(r => [r.from, share[r.from] * r.part])
        const all = feeders.reduce((s, f) => s + f[1], 0)
        for (const m of piles[page]) {
          let dice = Math.random() * all
          m.from = m.was = Math.random() < state.bored / PAGES / share[page] ? lost() : feeders.find(f => (dice -= f[1]) < 0)?.[0] ?? lost();
          const p = PLACES[m.place];
          [m.x, m.y, m.z] = [SPOTS[page][0] + p[0], p[1], SPOTS[page][1] + p[2]]
        }
        high[page] = height(page)
      }
    }

    function leave(page, rope) {
      const pile = piles[page]
      const k = pile.length - 1 - Math.floor(Math.random() * Math.min(pile.length, 50 + pile.length * 0.06)) // someone near the top
      const m = pile[k]
      const top = pile.pop()
      if (top !== m) { pile[k] = top; top.place = k }
      m.was = m.from
      m.from = page
      m.rope = rope
      go(m, rope ? FLY : RISE)
    }

    function step(h) {
      // Every visitor clicks at random. The clicks are dealt out evenly: what dice do in the long run, without the lumps
      const clicks = page => piles[page].length * RATE * h
      for (const r of ropes) for (r.due += clicks(r.from) * (1 - state.bored) * r.part; r.due >= 1 && piles[r.from].length; r.due--) leave(r.from, r)
      for (let page = 0; page < PAGES; page++) for (idle[page] += clicks(page) * state.bored; idle[page] >= 1 && piles[page].length; idle[page]--) leave(page)
      for (const m of crowd) {
        if (m.mode === REST) continue
        if (m.mode === FLY) {
          m.u += h / m.rope.time
          if (m.u < 1) continue
          if (m.rope.over >= 0) land(m, m.rope.over)
          else { go(m, SPILL); [m.vx, m.vy, m.vz] = [m.a * 2.2, 1 + Math.random() * 2, m.b * 2.2] }
        } else if (m.mode === SPILL) {
          m.u += h / 0.9
          m.vy -= 14 * h
          m.x += m.vx * h
          m.y += m.vy * h
          m.z += m.vz * h
          if (m.y < SMALL) { m.y = SMALL; m.vy *= -0.5 }
          if (m.u >= 1) { m.page = lost(); go(m, RAIN) }
        } else if (m.mode === RISE) {
          if ((m.u += h / 0.4) >= 1) { m.page = lost(); go(m, RAIN) }
        } else if ((m.u += h / 0.75) >= 1) land(m, m.page)
      }
    }

    const vaos = [gl.createVertexArray(), gl.createVertexArray()]
    const data = new Float32Array(COUNT * 8)
    const buffer = gl.createBuffer()
    gl.bindVertexArray(vaos[1])
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
    for (const slot of [0, 1]) {
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 32, slot * 16)
    }

    // The share of all visitors, printed on every page
    const print = document.createElement('canvas');
    [print.width, print.height] = [1024, 512]
    const ink = print.getContext('2d')
    let printed = ''
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    function write() {
      const text = share.map(v => `${Math.round(v * 100)}%`)
      if (printed === text.join()) return
      printed = text.join()
      ink.fillStyle = '#fff'
      ink.fillRect(0, 0, 1024, 512)
      ink.fillStyle = INK
      ink.textAlign = 'center'
      ink.font = '118px "Abril Fatface", Georgia, serif'
      text.forEach((t, i) => ink.fillText(t, (i % 4) * 256 + 128, Math.floor(i / 4) * 128 + 104))
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
    state.ready?.then(() => { printed = '' })

    /* ---- The hand ---- */
    let M = new Float32Array(16)
    const project = (x, y, z) => {
      const w = M[3] * x + M[7] * y + M[11] * z + M[15]
      return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * view.w, (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * view.h, w]
    }
    const gapTo = ([x, y]) => Math.hypot(x - pointer.x, y - pointer.y)
    /** The spot on the table under the pointer */
    function table() {
      const [nx, ny] = [(pointer.x / view.w) * 2 - 1, 1 - (pointer.y / view.h) * 2]
      const [a, b, c, d] = [M[0] - nx * M[3], M[8] - nx * M[11], M[1] - ny * M[3], M[9] - ny * M[11]]
      const [e, f, det] = [nx * M[15] - M[12], ny * M[15] - M[13], a * d - b * c]
      return [(e * d - b * f) / det, FLOOR, (a * f - e * c) / det]
    }
    /** The page under the pointer, or the nearest one. Pointing at a tower counts as well */
    function target(not, reach) {
      let best = [reach, -1]
      SPOTS.forEach(([x, z], i) => {
        if (i === not) return
        for (let k = 0; k <= 6; k++) {
          const d = gapTo(project(x, FLOOR + ((high[i] - FLOOR) * k) / 6, z + (k ? 0 : 0.4)))
          if (d < best[0]) best = [d, i]
        }
      })
      return best[1]
    }
    const along = (r, u, side = 0, up = 0) => {
      const [x, z] = SPOTS[r.from]
      const [dx, dz] = [r.aim[0] - x, r.aim[2] - z]
      const far = Math.hypot(dx, dz) + 1e-4
      const bow = 0.17 * far * Math.sin(Math.PI * u) + side
      return [x + dx * u - (dz / far) * bow, high[r.from] + (r.aim[1] - high[r.from]) * u + 4 * r.lift * u * (1 - u) + up, z + dz * u + (dx / far) * bow]
    }
    const nearest = () => ropes.map((r, i) => {
      let d = gapTo(project(SPOTS[r.from][0], high[r.from] * 0.5, SPOTS[r.from][1])) + 20
      for (let u = 0.2; u <= 1; u += 0.1) d = Math.min(d, gapTo(project(...along(r, u))))
      return [d - r.thick * 90, i]
    }).sort((a, b) => a[0] - b[0])[0][1]

    let owed = 0
    let hush = 0 // seconds the tour keeps still
    let grip = [0, 0]
    const moved = () => gapTo(grip) > 8
    let warm = 2.4 // start in the middle of it, with the streams already flowing
    return {
      again() {
        state.links = START.map(l => [...l])
        state.mine = false
        clock = 0
        held = -1
        tie()
      },
      set(patch) { if ('bored' in patch) { hush = 10; aims() } },
      press() { held = nearest(); grip = [pointer.x, pointer.y] },
      release() {
        if (held < 0) return
        const [link, page] = moved() ? [held, target(ropes[held].from, Infinity)] : [0, target(GIANT, view.h * 0.09)] // a click without a drag calls the giant
        held = -1
        if (page < 0) return
        state.links[link][1] = page
        state.mine = true
        tie()
      },
      frame(dt) {
        do {
          const h = warm > 0 ? 1 / 60 : dt
          warm -= h
          this.advance(h)
        } while (warm > 0)
        this.draw()
      },
      advance(dt) {
        if (!state.mine && held < 0) {
          if ((hush -= dt) < 0) clock += dt
          const to = TOUR[clock < 5 ? 0 : (1 + Math.floor((clock - 5) / 6.5)) % TOUR.length]
          if (state.links[0][1] !== to) { state.links[0][1] = to; tie() }
        }
        const ease = k => 1 - Math.exp(-dt * k)
        const seated = piles.reduce((s, p) => s + p.length, 0)
        for (let i = 0; i < PAGES; i++) {
          high[i] += (height(i) - high[i]) * ease(9)
          share[i] += (piles[i].length / seated - share[i]) * ease(3)
        }
        const lit = pointer.over && pointer.hands && held < 0 ? nearest() : held // the stream that a press would grab
        ropes.forEach((r, i) => {
          let goal = [SPOTS[r.to][0], high[r.to], SPOTS[r.to][1]]
          if (i === held && moved()) {
            const page = target(r.from, (view.h * 0.09))
            r.lit = page
            goal = page < 0 ? table() : [SPOTS[page][0], high[page], SPOTS[page][1]]
          }
          for (let k = 0; k < 3; k++) r.aim[k] += (goal[k] - r.aim[k]) * ease(i === held ? 14 : 4.5)
          const far = Math.hypot(r.aim[0] - SPOTS[r.from][0], r.aim[2] - SPOTS[r.from][1])
          r.over = SPOTS.findIndex(([x, z], k) => k !== r.from && Math.hypot(x - r.aim[0], z - r.aim[2]) < 0.8)
          r.lift = Math.abs(r.aim[1] - high[r.from]) / 2 + 0.25 + 0.135 * far
          r.time = 0.85 + 0.09 * far
          const across = (piles[r.from].length * RATE * (1 - state.bored) * r.part * r.time * 2 * SMALL) / (far + r.lift * 1.6)
          r.thick += (Math.min(WIDE * 0.7, SMALL * Math.sqrt(Math.max(0, across - 0.5) * 1.6)) - r.thick) * ease(4)
          r.glow += ((i === lit ? 1 : 0) - r.glow) * ease(10)
        })
        owed += dt
        for (; owed > 1 / 120; owed -= 1 / 60) step(1 / 60)

        const settle = ease(11)
        for (const m of crowd) {
          if (m.mode === REST) {
            const p = PLACES[m.place]
            const [x, z] = SPOTS[m.page]
            m.x += (x + p[0] - m.x) * settle
            m.y += (p[1] - m.y) * settle
            m.z += (z + p[2] - m.z) * settle
            m.size += (1 - m.size) * settle
          } else if (m.mode === FLY) {
            const [x, y, z] = along(m.rope, m.u, m.a * m.rope.thick, m.b * m.rope.thick)
            const free = smooth(m.u / 0.22);
            [m.x, m.y, m.z] = [m.sx + (x - m.sx) * free, m.sy + (y - m.sy) * free, m.sz + (z - m.sz) * free]
            m.size = 1 + 0.3 * m.rope.glow
          } else if (m.mode === SPILL) m.size = 1 - m.u ** 3
          else if (m.mode === RISE) {
            m.y = m.sy + m.u * m.u * 0.8
            m.size = 1 - m.u
          } else {
            const [x, z] = SPOTS[m.page];
            [m.x, m.y, m.z] = [x + m.a * WIDE * 0.75, high[m.page] + 1.1 * (1 - m.u * m.u), z + m.b * WIDE * 0.75]
            m.size = smooth(m.u * 1.6) * 0.7
          }
        }
        state.top = leaders.map(i => [Math.round(share[i] * 100), state.links.filter(l => l[1] === i).length])
      },
      draw() {
        crowd.forEach((m, i) => {
          const [from, was] = [colors[m.from], colors[m.was]]
          const fresh = m.mode === FLY || m.mode === RISE ? Math.min(1, m.u * 5) : 1 // the color changes on the way out
          let light = m.mode === FLY && m.rope.thick > SMALL * 1.6 ? 1 : -1 // below zero: too thin to cast a shadow
          if (m.mode === REST) {
            const [x, z] = SPOTS[m.page]
            light = 0.86 + 0.2 * ((x - m.x) / WIDE) + 0.12 * Math.min(1, m.y / high[m.page])
          }
          data.set([m.x, m.y, m.z, m.size, was[0] + (from[0] - was[0]) * fresh, was[1] + (from[1] - was[1]) * fresh, was[2] + (from[2] - was[2]) * fresh, light], i * 8)
        })
        const pitch = 0.6
        M = orbit(view.w / view.h, { yaw: 0.1 * Math.sin(view.t * 0.21), pitch, dist: 12.3, fov: FOV, lift: 0.74 })
        const common = { u_view: M, u_px: (SMALL * canvas.height) / Math.tan(FOV / 2) }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(...rgb(GROUND), 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.disable(gl.DEPTH_TEST)

        write()
        gl.bindVertexArray(vaos[0])
        const paper = { ...common, u_spot: SPOTS.flat(), u_bar: colors.flat(), u_lit: held < 0 ? -1 : ropes[held].lit ?? -1, u_tint: held < 0 ? [1, 1, 1] : colors[ropes[held].from] }
        sheet({ ...paper, u_high: 0, u_paper: [0.8, 0.6, 0.28], u_side: 1 })
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PAGES)
        sheet({ ...paper, u_high: FLOOR, u_paper: [1, 0.99, 0.96], u_side: 0 })
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PAGES)

        gl.bindVertexArray(vaos[1])
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data)
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.DST_COLOR, gl.ZERO)
        gl.enable(gl.STENCIL_TEST) // every spot gets dark once, however many marbles are above it
        gl.stencilFunc(gl.EQUAL, 0, 255)
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
        shadow({ ...common, u_flat: Math.sin(pitch), u_shade: [0.87, 0.79, 0.72] })
        gl.drawArrays(gl.POINTS, 0, COUNT)
        gl.disable(gl.STENCIL_TEST)
        gl.disable(gl.BLEND)

        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.enable(gl.DEPTH_TEST)
        marble(common)
        gl.drawArrays(gl.POINTS, 0, COUNT)
      },
    }
  },
}

const aimed = to => START.map((l, i) => (i ? l : [GIANT, to]))
const near = (a, b, by = 0.001) => Math.abs(a - b) < by

export const facts = [
  ['one link from the giant brings 38.5% of all visitors, ten links from nobodies 6.1%', () => { const r = ranking(START); return near(r[FRIEND], 0.385) && near(r[RIVAL], 0.061) }],
  ['without that one link the page falls to 1.2%', () => near(ranking(aimed(RIVAL))[FRIEND], 0.0115)],
  ['whichever page the giant points at becomes number one or two', () => SPOTS.every((_, to) => !to || [...ranking(aimed(to))].sort((a, b) => b - a).indexOf(ranking(aimed(to))[to]) < 2)],
  ['if nobody ever gets bored, the giant and its friend end up with everyone', () => { const r = ranking(START, 0); return near(r[GIANT] + r[FRIEND], 1) }],
  ['20,000 people clicking at random find the same ranks as the formula', () => {
    let seed = 1
    const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const seen = Array(PAGES).fill(0)
    for (let i = 0; i < 20000; i++) {
      let at = Math.floor(dice() * PAGES)
      for (let k = 0; k < 40 + (i % 2); k++) {
        const out = START.filter(l => l[0] === at)
        at = dice() < BORED ? Math.floor(dice() * PAGES) : out[Math.floor(dice() * out.length)][1]
      }
      seen[at] += 1 / 20000
    }
    return ranking(START).every((r, i) => near(r, seen[i], 0.012))
  }],
]
