// Why planets run on ellipses. Smash one: every piece takes an ellipse of its own around the sun. All pieces carry the same
// energy, so each needs the same year for a round, and they are home at the same moment. This works only when the pull fades with
// exactly the square of the distance. A hair off, no path closes and the planet never comes back together
import { fullscreen, glContext, program, ramp, rampTexture, rgb } from '../lib/gl.js'

const TAU = Math.PI * 2
const SUN = 0.2 // its radius. The planet is about 1 away
const [BALL, INNER, OUTER] = [0.3, 0.385, 0.64] // the planet and its ring
const YEAR = 4.4 // seconds for one round at distance 1
const PACE = TAU / YEAR
const STEP = TAU / 600
const WARM = ['#fff0cf', '#ffc21f', '#ff7a1f', '#ff3355', '#ff8fc6'] // the ball, which goes one way round
const WAYS = [0.43, 0.56, 0.06, 0.93, 0.57] // where the red marble goes, a new way each time
const COOL = ['#ffffff', '#a5f4ff', '#25cdf5', '#33e0a8', '#e6fff6'] // the ring, which goes the other way

/** One Runge-Kutta step for the piece at s[i] = x, y, speed x, speed y. The sun sits at 0, 0 and pulls with k / distance^p */
function fall(s, i, h, p, k = 1) {
  const f = (x, y) => { const d = x * x + y * y; return -k / (d * Math.sqrt(d)) * (p === 2 ? 1 : Math.exp(Math.log(d) * (1 - p / 2))) }
  const [x, y, u, v, g] = [s[i], s[i + 1], s[i + 2], s[i + 3], h / 2]
  let q = f(x, y)
  const [a1, b1, u2, v2] = [x * q, y * q, u + x * q * g, v + y * q * g]
  q = f(x + u * g, y + v * g)
  const [a2, b2] = [(x + u * g) * q, (y + v * g) * q], [u3, v3] = [u + a2 * g, v + b2 * g]
  q = f(x + u2 * g, y + v2 * g)
  const [a3, b3] = [(x + u2 * g) * q, (y + v2 * g) * q], [u4, v4] = [u + a3 * h, v + b3 * h]
  q = f(x + u3 * h, y + v3 * h)
  s[i] = x + (u + 2 * u2 + 2 * u3 + u4) * h / 6
  s[i + 1] = y + (v + 2 * v2 + 2 * v3 + v4) * h / 6
  s[i + 2] = u + (a1 + 2 * a2 + 2 * a3 + (x + u3 * h) * q) * h / 6
  s[i + 3] = v + (b1 + 2 * b2 + 2 * b3 + (y + v3 * h) * q) * h / 6
}

/** Throw the piece at s[i] with the energy of a planet at distance a. way: below 1/2 round one side, above it round the other. None hits the sun */
function launch(s, i, way, a) {
  const [r, near] = [Math.hypot(s[i], s[i + 1]), SUN * 1.3]
  const speed = Math.sqrt(Math.max(0.02, 2 / r - 1 / a))
  const spare = Math.asin(Math.min(1, Math.sqrt(near * (2 - near / a)) / (r * speed)))
  const turn = Math.atan2(s[i + 1], s[i]) + (way < 0.5 ? 1 : -1) * (spare + (Math.PI - 2 * spare) * ((way % 0.5) * 2))
  s[i + 2] = speed * Math.cos(turn)
  s[i + 3] = speed * Math.sin(turn)
}

const GROUND = `
uniform vec2 u_res, u_s, u_o, u_at; uniform vec3 u_bg; uniform float u_wave, u_hit, u_big, u_time; out vec4 o;
void main(){
  vec2 p=((gl_FragCoord.xy/u_res)*2.-1.-u_o)/u_s; float r=length(p), R=${SUN}*u_big, d=length(p-u_at)-u_wave;
  vec3 c=mix(u_bg,vec3(.30,.42,1.),.62*exp(-r*r*2.2));
  c=mix(c,vec3(1.,.42,.35),.75*exp(-max(r-R,0.)*13.));
  c+=vec3(.30,.34,.20)*u_hit*exp(-d*d*50.);
  float z=sqrt(max(0.,1.-r*r/(R*R)));
  vec3 s=mix(vec3(1.,.36,.02),vec3(1.,.84,.10),pow(z,.7));
  vec2 e=p/R-vec2(-.3,.36); s=mix(s,vec3(1.,.97,.62),.85*exp(-dot(e,e)*5.)); s+=.045*z*sin(p.x*21.+sin(p.y*17.+u_time*.8)*1.7+u_time*.5)*sin(p.y*19.-sin(p.x*23.-u_time*.6)*1.9);
  o=vec4(mix(c,s,smoothstep(R+.004,R-.004,r)),1.);
}`

const TRACK = `
layout(location=0) in vec3 a_a; layout(location=1) in vec3 a_b; uniform vec2 u_s, u_o, u_px, u_at; uniform float u_w, u_wave, u_hit; out float v_hue, v_up;
void main(){
  vec2 a=a_a.xy*u_s, b=a_b.xy*u_s, d=normalize((b-a)/u_px+1e-6); int k=gl_VertexID; vec2 q=k<2?a_a.xy:a_b.xy;
  float far=length(q-u_at)-u_wave; v_up=u_hit*exp(-far*far*30.); v_hue=a_a.z;
  gl_Position=vec4(mix(a,b,float(k/2))+vec2(-d.y,d.x)*u_px*u_w*(1.+1.6*v_up)*(k%2==0?-1.:1.)+u_o,0.,a_a.z==a_b.z?1.:0.);
}`
const SILK = `
layout(location=0) in vec3 a_a; uniform vec2 u_s, u_o, u_at; uniform float u_wave, u_hit; out float v_hue, v_up;
void main(){ float far=length(a_a.xy-u_at)-u_wave; v_up=.3*u_hit*exp(-far*far*30.); v_hue=a_a.z; gl_Position=vec4(a_a.xy*u_s+u_o,0.,1.); }`
const PAINT = 'uniform sampler2D u_ramp; uniform float u_a; uniform vec4 u_solo; in float v_hue, v_up; out vec4 o; void main(){ o=vec4(mix(mix(texture(u_ramp,vec2(v_hue,.5)).rgb,vec3(1.),v_up*.8),u_solo.rgb,u_solo.a),min(1.,u_a+v_up*.6)); }'

// mode 0: the marble. 1: its shadow, thrown away from the sun. 2: the nest, the dark place where it belongs
const MARBLE = `
layout(location=0) in vec2 a_p; layout(location=1) in vec3 a_home; layout(location=2) in vec4 a_c; uniform vec2 u_s, u_o, u_at; uniform float u_k, u_mode, u_flash; uniform int u_red; out vec3 v_c; out vec2 v_l; out float v_px;
void main(){
  vec2 home=u_at+a_home.xy, p=u_mode>1.5?home:a_p; float in_=exp(-dot(p-home,p-home)*160.);
  vec3 L=normalize(vec3(-normalize(u_at),.42)); float ball=step(length(a_home),${BALL * 1.01});
  float axis=length(a_home-L*dot(a_home,L)), dark=(1.-smoothstep(${BALL * 0.9},${BALL * 1.05},axis))*step(dot(a_home,L),0.);
  float day=mix(1.05-.8*dark,.16+1.02*max(dot(a_home,L)/${BALL},0.),ball);
  bool red=gl_VertexID==u_red; if(red) day=1.1;
  v_c=a_c.rgb*mix(mix(1.3,.78,smoothstep(.3,1.7,length(p))),day,in_); v_c=mix(v_c,vec3(1.,.97,.85),u_flash*in_); v_l=-normalize(p); vec2 q=p;
  if(u_mode==1.) q+=normalize(p)*mix(.055,.03,in_);
  gl_Position=vec4(q*u_s+u_o,0.,1.); v_px=gl_PointSize=a_c.w*u_k*(u_mode==1.?1.35:1.)*(red?1.:mix(1.25+1.2*pow(fract(sin(float(gl_VertexID)*12.99)*43758.5),4.),1.,in_));
}`
const SHINE = `
uniform float u_mode; uniform vec3 u_bg; in vec3 v_c; in vec2 v_l; in float v_px; out vec4 o;
void main(){
  vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.; float r=dot(q,q), a=1.-smoothstep(1.-4./v_px,1.,r); if(r>1.) discard;
  if(u_mode==1.){ o=vec4(u_bg*.25,.34*(1.-r)); return; }
  if(u_mode==2.){ o=vec4(u_bg*.62,.5*a); return; }
  vec3 n=vec3(q,sqrt(1.-r)), L=normalize(vec3(v_l*.95,.75)); float d=max(dot(n,L),0.), s=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),40.);
  o=vec4(v_c*(.38+.78*d)+s*.75*(.25+.75*min(1.,dot(v_c,vec3(.6)))),a);
}`

const WORDS = `uniform vec4 u_box; out vec2 v_q; void main(){ v_q=vec2(gl_VertexID%2,gl_VertexID/2); gl_Position=vec4(mix(u_box.xy,u_box.zw,v_q),0.,1.); }`
const INK = 'uniform sampler2D u_text; in vec2 v_q; out vec4 o; void main(){ o=texture(u_text,vec2(v_q.x,1.-v_q.y)); }'

/** A planet with a ring, made of marbles: where each belongs, its color, and which way it will fly */
function build(d) {
  const list = []
  const [tilt, roll] = [0.34, 0.42]
  const [st, ct, sr, cr] = [Math.sin(tilt), Math.cos(tilt), Math.sin(roll), Math.cos(roll)]
  const add = (x, y, z, hue, layer) => {
    const loose = 0.5 * (hue % 0.5) * 2 + 0.5 * Math.random()
    list.push({ at: [x * cr - y * sr, x * sr + y * cr, z], hue, layer, way: (hue < 0.5 ? 0 : 0.5) + 0.499 * loose })
  }
  const bands = [4, 1, 3, 0, 2, 1, 0, 3, 1, 4, 2]
  const skin = Math.round((4 * Math.PI * BALL * BALL) / (0.62 * d * d))
  for (let i = 0; i < skin * 1.5; i++) {
    const inside = i >= skin
    const [y, a] = inside ? [Math.random() * 2 - 1, Math.random() * TAU] : [1 - (2 * i + 1) / skin, i * 2.399963]
    const [w, r] = [Math.sqrt(1 - y * y), inside ? BALL * 0.85 * Math.cbrt(Math.random()) : BALL]
    const z = w * Math.sin(a)
    if (!inside && z * ct + y * st < -0.1) continue // the far side nobody sees
    const band = bands[Math.min(10, Math.floor((y + 1) * 5.5))]
    add(w * Math.cos(a) * r, (y * ct - z * st) * r, (y * st + z * ct) * r, (band / 4) * 0.49, 1 + z * r)
  }
  for (let r = INNER; r < OUTER; r += d * 0.92) {
    if (r > 0.49 && r < 0.515) continue // the gap in the ring
    const n = Math.round((TAU * r) / (d * 0.96))
    for (let i = 0; i < n; i++) {
      const a = ((i + r * 77) / n) * TAU
      add(r * Math.cos(a), r * Math.sin(a) * st, -r * Math.sin(a) * ct, 0.505 + 0.49 * ((r - INNER) / (OUTER - INNER)), Math.sin(a) > 0 ? 0 : 3)
    }
  }
  list.sort((a, b) => a.layer - b.layer)
  return [...list, { at: [0, 0, BALL], hue: 0, way: WAYS[0], red: true }]
}

export const planets = {
  /** Leave law empty and the piece tours on its own: once with the true law, once with one that is a little off */
  defaults: { law: null, ground: '#1c2cf0' },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true })
    const [ground, silk, track, marble, words] = [fullscreen(gl, GROUND), program(gl, SILK, PAINT), program(gl, TRACK, PAINT), program(gl, MARBLE, SHINE), program(gl, WORDS, INK)]
    const d = view.w < 500 ? 0.026 : 0.0195
    const all = build(d)
    const N = all.length
    const tint = ramp([...WARM, ...COOL])
    const [s, pos, speed] = [new Float64Array(N * 4), new Float32Array(N * 2), new Float32Array(N)]
    const [homes, looks] = [new Float32Array(N * 3), new Float32Array(N * 4)]
    all.forEach((m, i) => { homes.set(m.at, i * 3); looks.set(m.red ? [1, 0.12, 0.2, 0.085] : [...tint(m.hue), d * 1.12], i * 4); speed[i] = 0.7 + 0.6 * Math.random() })

    const [TRACKS, SEG] = [92, 130]
    const web = new Float32Array(TRACKS * (SEG * 2 + 1) * 3)
    const FINE = 420 // the path of the red marble in small steps, three rounds long, and when it gets to each of them
    const [solo, when] = [new Float32Array((FINE * 3 + 1) * 3), new Float32Array(FINE * 3 + 1)]
    const [B, vao] = [Array.from({ length: 6 }, () => gl.createBuffer()), Array.from({ length: 5 }, () => gl.createVertexArray())]
    const slot = (n, b, size, stride, off, each) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(n, each) }
    const fill = (b, data, how) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, how) }
    fill(B[1], homes, gl.STATIC_DRAW)
    fill(B[2], looks, gl.STATIC_DRAW)
    gl.bindVertexArray(vao[0]); slot(0, B[0], 2, 0, 0, 0); slot(1, B[1], 3, 0, 0, 0); slot(2, B[2], 4, 0, 0, 0)
    gl.bindVertexArray(vao[1]); slot(0, B[3], 3, 12, 0, 1); slot(1, B[3], 3, 12, 12, 1)
    gl.bindVertexArray(vao[4]); slot(0, B[5], 3, 12, 0, 1); slot(1, B[5], 3, 12, 12, 1)
    const cloth = []
    for (let w = 0; w < TRACKS - 1; w++) if (w !== TRACKS / 2 - 1) for (let j = 0; j < SEG * 2; j++) {
      const a = w * (SEG * 2 + 1) + j, b = a + SEG * 2 + 1
      cloth.push(a, b, a + 1, a + 1, b, b + 1)
    }
    gl.bindVertexArray(vao[2]); slot(0, B[3], 3, 12, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B[4])
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cloth), gl.STATIC_DRAW)
    rampTexture(gl, [...WARM, ...COOL])

    const pen = Object.assign(document.createElement('canvas'), { width: 640, height: 200 }).getContext('2d')
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    let written = ''
    state.ready?.then(() => { written = '' })

    // Where the tour puts the planet, as angle and distance, and the law it tries there
    const tour = [[0.76, 1, 2], [0.76, 1, 2.09], [-0.6, 0.98, 2], [-0.6, 0.98, 1.91], [1.35, 0.92, 2], [1.35, 0.92, 2.09]]
    const spot = ([a, r]) => [Math.cos(a) * r, Math.sin(a) * r]
    let stop = 0
    let bursts = 0
    let at = state.at ?? spot(tour[0])
    let aim = at
    let law = 2
    let mode = 'fly'
    let clock = 0 // seconds in this mode
    let time = 0 // since the burst, in the units of the simulation
    let left = 0 // simulation time not yet used up
    let placed = !!state.placed // someone chose a place for the planet
    let hit = 0, wave = 9, pulse = 0
    let drawn = ''

    const far = () => Math.hypot(...at)
    const year = () => TAU * far() ** 1.5
    const change = next => { mode = next; clock = 0 }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches // then only one still picture is shown: the planet in one piece
    const goal = () => {
      const p = state.law ?? (calm ? 2 : tour[stop][2])
      return Math.abs(p - 2) < 0.004 ? 2 : p
    }

    function burst() {
      const a = far()
      all[N - 1].way = WAYS[bursts++ % WAYS.length]
      for (let i = 0; i < N; i++) {
        s[i * 4] = at[0] + homes[i * 3]
        s[i * 4 + 1] = at[1] + homes[i * 3 + 1]
        launch(s, i * 4, all[i].way, a)
      }
      time = left = 0
      wave = 0.1
      hit = 0.8
      change('fly')
    }
    function advance(t) {
      const [h, k] = [STEP, far() ** (law - 2)]
      for (left += t; left >= h; left -= h, time += h) for (let i = 0; i < N; i++) fall(s, i * 4, h, law, k)
    }
    function next() {
      stop = (stop + 1) % tour.length
      if (!placed) aim = spot(tour[stop])
    }
    /** The paths of pieces from the middle in every direction, two rounds long, and the one of the red marble */
    function spin() {
      const [a, b] = [far(), [0, 0, 0, 0]]
      const k = a ** (law - 2)
      for (let w = 0, n = 0; w < TRACKS; w++) {
        const way = (w + 0.5) / TRACKS
        b[0] = at[0]; b[1] = at[1]
        launch(b, 0, way, a)
        for (let j = 0; j <= SEG * 2; j++) {
          web[n++] = b[0]; web[n++] = b[1]; web[n++] = way
          fall(b, 0, (Math.hypot(b[0], b[1]) * Math.sqrt(a) * TAU) / SEG, law, k)
        }
      }
      fill(B[3], web, gl.DYNAMIC_DRAW)
      b[0] = at[0]; b[1] = at[1]
      launch(b, 0, all[N - 1].way, a)
      for (let j = 0, t = 0; j <= FINE * 3; j++) {
        solo.set([b[0], b[1], 1], j * 3)
        when[j] = t
        const h = (Math.hypot(b[0], b[1]) * Math.sqrt(a) * TAU) / FINE
        t += h
        fall(b, 0, h, law, k)
      }
      fill(B[5], solo, gl.DYNAMIC_DRAW)
    }

    burst()
    advance(year() * 0.42) // begin in the middle of the storm

    return {
      set(patch) { if ('law' in patch) { change('gather'); aim = at } },
      frame(dt) {
        const unit = Math.min(view.w, view.h) * 0.485
        const sun = [view.w * 0.405, view.h * 0.565]
        const held = pointer.down || (pointer.over && !pointer.hands)
        clock += dt

        if (held) { // all pieces fly to the hand
          if (mode !== 'gather') { change('gather'); if (state.law == null) stop -= stop % 2 }
          placed = state.placed = true
          const [x, y] = [(pointer.x - sun[0]) / unit, (sun[1] - pointer.y) / unit]
          const r = Math.hypot(x, y)
          const keep = Math.min(1.55, Math.max(0.78, r)) / r
          if (r > 0.01) aim = [x * keep, y * keep]
        }
        if (mode !== 'fly') {
          const ease = 1 - Math.exp(-dt * (held ? 16 : 5)) // it swings around the sun and never through it
          const angle = Math.atan2(at[1], at[0]) + Math.atan2(at[0] * aim[1] - at[1] * aim[0], at[0] * aim[0] + at[1] * aim[1]) * ease
          at = spot([angle, far() + (Math.hypot(...aim) - far()) * ease])
          if (mode !== 'whole' || clock > 0.6) law += (goal() - law) * (1 - Math.exp(-dt * 6))
          if (Math.abs(goal() - law) < 0.0006) law = goal()
        }
        state.at = at
        state.now = law

        if (mode === 'gather') {
          for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) {
            const j = i * 4 + c
            s[j + 2] += ((at[c] + homes[i * 3 + c] - s[j]) * 190 * speed[i] - s[j + 2] * 17 * speed[i]) * h
            s[j] += s[j + 2] * h
          }
          if (!held && clock > 0.95 && law === goal()) burst()
        } else if (mode === 'fly') {
          const laps = time / year()
          const slow = law === 2 ? 1 : 1 - 0.62 * Math.exp(-(((laps - Math.round(laps)) / 0.05) ** 2)) * (laps > 0.5)
          advance(dt * PACE * slow)
          if (law === 2 && time >= year()) { // everybody is home. They come in at full speed, so the planet rings like a bell
            for (let i = 0; i < N; i++) { s[i * 4] = at[0] + homes[i * 3]; s[i * 4 + 1] = at[1] + homes[i * 3 + 1]; launch(s, i * 4, all[i].way, far()) }
            wave = 0; hit = 1; pulse = 1
            change('whole')
            if (state.law == null) next()
          } else if (law !== 2 && laps > (state.law == null ? 1.45 : 3.4)) {
            if (state.law == null) next()
            for (let i = 0; i < N; i++) { s[i * 4 + 2] *= PACE; s[i * 4 + 3] *= PACE }
            change('gather')
          }
        } else if (clock > 1.45 && law === goal()) burst()

        const ring = mode === 'whole' ? (PACE / 30) * Math.exp(-clock * 7) * Math.sin(clock * 30) : 0
        const crouch = mode === 'whole' ? 1 - 0.07 * Math.max(0, Math.min(1, (clock - 1.27) / 0.18)) : 1
        for (let i = 0; i < N; i++) {
          const j = i * 4
          pos[i * 2] = mode === 'whole' ? at[0] + homes[i * 3] * crouch + s[j + 2] * ring : s[j]
          pos[i * 2 + 1] = mode === 'whole' ? at[1] + homes[i * 3 + 1] * crouch + s[j + 3] * ring : s[j + 1]
        }
        wave += dt * 2.6
        hit *= Math.exp(-dt * 1.7)
        pulse *= Math.exp(-dt * 4)

        const key = [...at, law, all[N - 1].way].map(v => v.toFixed(4)).join()
        if (key !== drawn) { drawn = key; spin() }

        const common = { u_s: [(2 * unit) / view.w, (2 * unit) / view.h], u_o: [(sun[0] / view.w) * 2 - 1, 1 - (sun[1] / view.h) * 2], u_at: at, u_wave: wave, u_hit: hit, u_bg: rgb(state.ground) }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.disable(gl.BLEND)
        ground({ ...common, u_res: [canvas.width, canvas.height], u_big: 1 + 0.12 * pulse * Math.cos(clock * 22), u_time: view.t })
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

        gl.bindVertexArray(vao[0])
        marble({ ...common, u_k: unit * view.dpr, u_mode: 2, u_red: N - 1, u_flash: mode === 'whole' ? 0.7 * Math.exp(-clock * 7) : 0 })
        gl.drawArrays(gl.POINTS, 0, N)
        gl.bindVertexArray(vao[2])
        silk({ ...common, u_a: 0.13, u_ramp: 0, u_solo: [0, 0, 0, 0] })
        gl.drawElements(gl.TRIANGLES, cloth.length, gl.UNSIGNED_SHORT, 0)
        gl.bindVertexArray(vao[1])
        track({ ...common, u_px: [2 / view.w, 2 / view.h], u_w: Math.max(1, unit * 0.0034), u_a: 0.42, u_ramp: 0, u_solo: [0, 0, 0, 0] })
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, web.length / 3 - 1)
        let shown = FINE * (law === 2 ? 1 : 2)
        if (mode === 'fly') for (shown = 0; shown < FINE * 3 && when[shown + 1] < time; shown++);
        const trail = () => {
          gl.bindVertexArray(vao[4])
          for (const [u_w, u_a, u_solo] of [[0.0125, 0.45, [...rgb(state.ground).map(v => v * 0.3), 1]], [0.0075, 1, [1, 1, 1, 1]]]) {
            track({ u_w: unit * u_w, u_a, u_solo })
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shown)
          }
          gl.bindVertexArray(vao[0])
        }
        if (mode !== 'fly') trail()
        gl.bindVertexArray(vao[0])
        fill(B[0], pos, gl.DYNAMIC_DRAW)
        for (const u_mode of [1, 0]) { marble({ u_mode }); gl.drawArrays(gl.POINTS, 0, N - 1) }
        if (mode === 'fly') trail()
        for (const u_mode of [1, 0]) { marble({ u_mode }); gl.drawArrays(gl.POINTS, N - 1, 1) }

        const text = law.toFixed(2)
        gl.activeTexture(gl.TEXTURE1)
        if (text !== written) {
          written = text
          pen.clearRect(0, 0, 640, 200)
          pen.fillStyle = '#fff'
          pen.strokeStyle = state.ground
          pen.lineJoin = 'round'
          pen.lineWidth = 26
          const big = '900 124px "Noto Serif SC", serif'
          pen.font = big
          const w = pen.measureText('1/r').width
          for (const how of ['strokeText', 'fillText']) for (const [font, t, x, y] of [[big, '1/r', 16, 172], ['900 88px "Noto Serif SC", serif', text, w + 26, 100]]) {
            pen.font = font
            pen[how](t, x, y)
          }
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas)
        }
        const tall = Math.max(46, Math.min(view.w, view.h) * 0.125)
        const margin = view.w > 500 ? 58 : 16
        const [x0, y0, x1, y1] = [margin, 12 + tall, margin + tall * 3.2, 12]
        gl.bindVertexArray(vao[3])
        words({ u_text: 1, u_box: [(x0 / view.w) * 2 - 1, 1 - (y0 / view.h) * 2, (x1 / view.w) * 2 - 1, 1 - (y1 / view.h) * 2] })
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        gl.activeTexture(gl.TEXTURE0)
      },
    }
  },
}

/** Follow one piece for a year: how far it is from where it began, and everything it passed on the way */
function follow(x, y, way, law) {
  const s = [x, y, 0, 0]
  launch(s, 0, way, 1)
  const [begin, path] = [[...s], [[x, y]]]
  for (let i = 0; i < 600; i++) { fall(s, 0, STEP, law); path.push([s[0], s[1]]) }
  return { begin, path, miss: Math.hypot(s[0] - x, s[1] - y) }
}
const crowd = law => Array.from({ length: 300 }, (_, i) => follow(1 + 0.6 * Math.sin(i * 2.4) * Math.sqrt(i / 300), 0.6 * Math.cos(i * 2.4) * Math.sqrt(i / 300), (i * 0.618) % 1, law))

export const facts = [
  ['300 pieces thrown in every direction are all back after exactly one year', () => crowd(2).every(c => c.miss < 0.001)],
  ['each of them ran on an ellipse with the sun in one focus', () => crowd(2).every(({ begin: [x, y, u, v], path }) => {
    const [h, r] = [x * v - y * u, Math.hypot(x, y)]
    const other = [-2 * (v * h - x / r), -2 * (-u * h - y / r)] // the empty focus
    return path.every(([a, b]) => Math.abs(Math.hypot(a, b) + Math.hypot(a - other[0], b - other[1]) - 2) < 0.002)
  })],
  ['with 2.09 instead of 2 they miss their place by more than a tenth of the distance to the sun on average', () => crowd(2.09).reduce((t, c) => t + c.miss, 0) / 300 > 0.1],
  ['none of them falls into the sun', () => crowd(2).every(c => c.path.every(([a, b]) => Math.hypot(a, b) > SUN))],
  ['twice as far away, a quarter of the pull is left', () => 2 ** -2 === 1 / 4],
]
