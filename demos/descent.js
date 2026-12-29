// Gradient descent: each ball feels only the slope under it and steps downhill. Neural networks are trained this way
import { fullscreen, glContext, orbit, program, rampTexture, rgb } from '../lib/gl.js'

const EDGE = 1.7 // the land is a square, 3.4 units wide
const GRID = 170
/** Hills and valleys: x, z, height (negative for a valley), width */
const HILLS = [
  [-0.95, -0.85, 0.85, 0.55], [0.95, -1.0, 1.05, 0.55], [0.05, -0.1, 0.5, 0.34], [-1.25, 0.85, 0.7, 0.5],
  [1.45, 0.35, 0.55, 0.42], [0.55, 0.85, -0.62, 0.5], [-0.5, 0.35, -0.34, 0.32], [0.05, -1.05, -0.3, 0.3], [-0.35, 1.45, 0.3, 0.35],
]

function height(x, z) {
  let h = 0.7 + 0.03 * Math.sin(x * 5) * Math.sin(z * 4 + 1)
  for (const [cx, cz, a, w] of HILLS) h += a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (w * w))
  return h
}
const slope = (x, z) => {
  const e = 1e-3
  return [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)]
}

const LAND = `
const float EDGE=${EDGE.toFixed(2)}; const int GRID=${GRID};
uniform vec4 u_hill[${HILLS.length}];
float height(vec2 p){
  float h=.7+.03*sin(p.x*5.)*sin(p.y*4.+1.);
  for(int i=0;i<${HILLS.length};i++){ vec2 d=p-u_hill[i].xy; h+=u_hill[i].z*exp(-dot(d,d)/(u_hill[i].w*u_hill[i].w)); }
  return h;
}`

const TERRAIN_VERTEX = `${LAND}
uniform mat4 u_view; uniform float u_wall; out vec3 v_p;
void main(){
  vec2 g; float y=1.;
  if(u_wall<.5) g=vec2(gl_VertexID%(GRID+1),gl_VertexID/(GRID+1))/float(GRID);
  else {                                                            // four side walls, like a block cut out of the ground
    int side=gl_VertexID/((GRID+1)*2), k=gl_VertexID%((GRID+1)*2); float t=float(k/2)/float(GRID);
    g=side==0?vec2(t,0.):side==1?vec2(1.,t):side==2?vec2(1.-t,1.):vec2(0.,1.-t); y=float(k%2);
  }
  vec2 p=(g*2.-1.)*EDGE;
  v_p=vec3(p.x,mix(-.35,height(p),y),p.y);
  gl_Position=u_view*vec4(v_p,1.);
}`

const TERRAIN_FRAGMENT = `${LAND}
uniform float u_wall; uniform sampler2D u_ramp; in vec3 v_p; out vec4 o;
void main(){
  float h=v_p.y;
  vec3 c=texture(u_ramp,vec2((h-.02)/1.85,.5)).rgb;
  float f=h*15., l=abs(fract(f-.5)-.5)/fwidth(f);
  if(u_wall>.5){ o=vec4(mix(c*.62,c*.5,1.-smoothstep(.5,1.5,l)),1.); return; }
  vec2 e=vec2(.004,0.), p=v_p.xz;
  vec3 n=normalize(vec3(height(p-e)-height(p+e),.008,height(p-e.yx)-height(p+e.yx)));
  float sun=clamp(dot(n,normalize(vec3(-.55,.75,.35))),0.,1.);
  c*=.5+.68*sun; c+=vec3(1.,.9,.75)*pow(sun,10.)*.14;
  c=mix(c,c*.55,(1.-smoothstep(.5,1.6,l))*.55);                     // contour lines
  o=vec4(c,1.);
}`

const BALL_VERTEX = `
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_color; uniform mat4 u_view; uniform float u_px; out vec4 v_color;
void main(){ gl_Position=u_view*vec4(a_p.xyz,1.); gl_PointSize=a_p.w*u_px/gl_Position.w; v_color=a_color; }`
const BALL_FRAGMENT = `
in vec4 v_color; out vec4 o;
void main(){
  vec2 c=gl_PointCoord*2.-1.; float r=dot(c,c); if(r>1.) discard;
  if(v_color.a<.5){ o=vec4(v_color.rgb,1.); return; }                // footprints
  vec3 n=vec3(c.x,-c.y,sqrt(1.-r)); float l=dot(n,normalize(vec3(-.5,.7,.6)));
  o=vec4(v_color.rgb*(.55+.5*max(l,0.))+pow(max(l,0.),24.)*.7,1.);
}`

const KINDS = {
  sgd: { color: rgb('#ffffff'), step(b, [gx, gz]) { b.x -= 0.013 * gx; b.z -= 0.013 * gz } },
  momentum: { color: rgb('#ff2f7d'), step(b, [gx, gz]) {
    b.vx = 0.94 * b.vx - 0.0021 * gx
    b.vz = 0.94 * b.vz - 0.0021 * gz
    b.x += b.vx
    b.z += b.vz
  } },
  adam: { color: rgb('#16104a'), step(b, g) {
    b.n++
    const move = ['vx', 'vz'].map((k, i) => {
      b[k] = 0.9 * b[k] + 0.1 * g[i]
      b[`s${k}`] = 0.99 * (b[`s${k}`] ?? 0) + 0.01 * g[i] ** 2
      return (0.017 * (b[k] / (1 - 0.9 ** b.n))) / (Math.sqrt(b[`s${k}`] / (1 - 0.99 ** b.n)) + 1e-3)
    })
    b.x -= move[0]
    b.z -= move[1]
  } },
}
const TRAIL = 26

export const descent = {
  defaults: { kind: 'all', sky: '#ffd9ec' },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true })
    const terrain = program(gl, TERRAIN_VERTEX, TERRAIN_FRAGMENT)
    const ball = program(gl, BALL_VERTEX, BALL_FRAGMENT)
    rampTexture(gl, ['#20267a', '#1b6fb3', '#19b3a6', '#8fdc7a', '#ffdf5a', '#ff9440', '#f0503c', '#fff4ea'])

    const empty = gl.createVertexArray()
    const index = new Uint32Array(GRID * GRID * 6)
    for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i
      index.set([a, a + GRID + 1, a + 1, a + 1, a + GRID + 1, a + GRID + 2], k)
      k += 6
    }
    gl.bindVertexArray(empty)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)

    const balls = []
    const most = view.w < 500 ? 90 : 160
    const points = new Float32Array(most * 2 * (TRAIL + 1) * 8)
    const dots = gl.createVertexArray()
    const buffer = gl.createBuffer()
    gl.bindVertexArray(dots)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16)

    function drop(x, z) {
      const names = state.kind === 'all' ? Object.keys(KINDS) : [state.kind]
      const kind = KINDS[names[Math.floor(Math.random() * names.length)]]
      balls.push({ x, z, vx: 0, vz: 0, n: 0, age: 0, fall: 0.9 + Math.random() * 0.5, speed: 0, kind, trail: [] })
      if (balls.length > most) balls.shift()
    }

    let [yaw, pitch] = [0.6, 0.72]
    let grab = null
    let moved = 0
    let matrix = null
    let [spare, rain] = [0, 0]

    /** Where a click lands: walk along the line of sight until it meets the ground */
    function hit() {
      const inv = invert(matrix)
      const at = depth => {
        const p = [(pointer.x / view.w) * 2 - 1, 1 - (pointer.y / view.h) * 2, depth, 1]
        const q = [0, 1, 2, 3].map(i => p.reduce((sum, v, k) => sum + v * inv[k * 4 + i], 0))
        return q.map(v => v / q[3])
      }
      const [a, b] = [at(-1), at(1)]
      for (let i = 0; i < 4000; i++) {
        const t = i / 4000 * 0.2
        const p = a.map((v, k) => v + (b[k] - v) * t)
        if (Math.abs(p[0]) < EDGE && Math.abs(p[2]) < EDGE && p[1] < height(p[0], p[2])) return [p[0], p[2]]
      }
      return null
    }

    return {
      set: patch => { if (patch.kind) balls.length = 0 },
      press() { grab = { x: pointer.x, y: pointer.y }; moved = 0 },
      release() {
        grab = null
        const at = moved < 6 && hit()
        if (at) for (let i = 0; i < 18; i++) drop(at[0] + (Math.random() - 0.5) * 0.16, at[1] + (Math.random() - 0.5) * 0.16)
      },
      frame(dt) {
        if (grab) {
          const [dx, dy] = [pointer.x - grab.x, pointer.y - grab.y]
          moved += Math.abs(dx) + Math.abs(dy)
          yaw += dx * 0.007
          pitch = Math.min(1.35, Math.max(0.25, pitch + dy * 0.005))
          grab = { x: pointer.x, y: pointer.y }
        } else yaw += dt * 0.13

        rain += dt * 20
        while (rain > 1) {
          rain--
          drop((Math.random() * 2 - 1) * EDGE * 0.93, (Math.random() * 2 - 1) * EDGE * 0.93)
        }
        spare += dt * 60
        for (; spare > 1; spare--) {
          for (const b of balls) {
            b.age++
            if (b.fall > 0) { // still falling through the air
              b.speed += 0.0028
              b.fall -= b.speed
              continue
            }
            if (b.age % 3 === 0) {
              b.trail.unshift(b.x, b.z)
              if (b.trail.length > TRAIL * 2) b.trail.length = TRAIL * 2
            }
            b.kind.step(b, slope(b.x, b.z))
            b.x = Math.min(EDGE - 0.03, Math.max(0.03 - EDGE, b.x))
            b.z = Math.min(EDGE - 0.03, Math.max(0.03 - EDGE, b.z))
          }
        }

        let n = 0
        for (const b of balls) {
          const size = 0.075 * Math.min(1, b.age / 10)
          points.set([b.x, height(b.x, b.z) + Math.max(0, b.fall) + 0.036, b.z, size, ...b.kind.color, 1], n++ * 8)
          for (let i = 0; i < b.trail.length; i += 2)
            points.set([b.trail[i], height(b.trail[i], b.trail[i + 1]) + 0.012, b.trail[i + 1], 0.026 * (1 - i / b.trail.length), ...b.kind.color, 0], n++ * 8)
        }

        matrix = orbit(view.w / view.h, { yaw, pitch, dist: 7.5, fov: 0.62, lift: 0.3 })
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(...rgb(state.sky), 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.DEPTH_TEST)
        gl.bindVertexArray(empty)
        terrain({ u_view: matrix, u_hill: HILLS.flat(), u_wall: 0 })
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0)
        terrain({ u_wall: 1 })
        for (let i = 0; i < 4; i++) gl.drawArrays(gl.TRIANGLE_STRIP, i * (GRID + 1) * 2, (GRID + 1) * 2)
        gl.bindVertexArray(dots)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, points.subarray(0, n * 8), gl.DYNAMIC_DRAW)
        ball({ u_view: matrix, u_px: canvas.height * 1.56 })
        gl.drawArrays(gl.POINTS, 0, n)
      },
    }
  },
}

/** Invert a 4×4 matrix, to turn a click on screen into a line of sight in space */
function invert(m) {
  const a = Array.from({ length: 4 }, (_, r) => [m[r], m[r + 4], m[r + 8], m[r + 12], ...[0, 1, 2, 3].map(c => +(c === r))])
  for (let c = 0; c < 4; c++) {
    let p = c
    for (let r = c + 1; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]
    const d = a[c][c]
    a[c] = a[c].map(v => v / d)
    for (let r = 0; r < 4; r++) if (r !== c) { const k = a[r][c]; a[r] = a[r].map((v, i) => v - k * a[c][i]) }
  }
  return Array.from({ length: 16 }, (_, i) => a[i % 4][4 + Math.floor(i / 4)])
}
