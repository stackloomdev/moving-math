// The front page: over a hundred thousand points form a mathematical sculpture, burst apart, and gather into the next
import { glContext, program, rgb } from '../lib/gl.js'
import { builders, FLOW } from './shapes.js'

/** bg: page color, title: big letters, small: small text, a/m/b: gradient of the points */
export const shapes = [
  { key: 'knot', name: { en: 'Trefoil knot', zh: '三叶结' }, tex: '\\bigl((2+\\cos 3t)\\cos 2t,\\ (2+\\cos 3t)\\sin 2t,\\ \\sin 3t\\bigr)', bg: '#ff4b2e', title: '#ffe9d2', small: '#2b0620', a: '#2f0540', m: '#c4175c', b: '#ffd447' },
  { key: 'lorenz', name: { en: 'Lorenz attractor', zh: '洛伦茨吸引子' }, tex: '\\dot x=\\sigma(y-x)\\quad \\dot y=x(\\rho-z)-y\\quad \\dot z=xy-\\beta z', bg: '#1b2fff', title: '#ffffff', small: '#ffffff', a: '#ffe45c', m: '#ffb08a', b: '#ff86cf' },
  { key: 'gyroid', name: { en: 'Gyroid', zh: 'Gyroid 极小曲面' }, tex: '\\sin x\\cos y+\\sin y\\cos z+\\sin z\\cos x=0', bg: '#ffc52e', title: '#e8213c', small: '#2b0f3d', a: '#1a0f52', m: '#5b1fb0', b: '#a03cf0' },
  { key: 'klein', name: { en: 'Klein bottle', zh: '克莱因瓶' }, tex: 'K=\\mathbb{RP}^2\\,\\#\\,\\mathbb{RP}^2,\\quad \\chi(K)=0', bg: '#ffb1d3', title: '#d0002e', small: '#3a0630', a: '#141a78', m: '#1557a8', b: '#00918b' },
  { key: 'shell', name: { en: 'Seashell', zh: '贝壳螺线' }, tex: 'r=e^{\\,0.17\\,\\theta}', bg: '#007a6c', title: '#8fe6d2', small: '#ffffff', a: '#fff3d6', m: '#ffcf8f', b: '#ff8f52' },
  { key: 'harmonic', name: { en: 'Spherical harmonic', zh: '球谐函数' }, tex: 'r=\\left|Y_5^3(\\theta,\\varphi)\\right|', bg: '#1a1140', title: '#ff5d3d', small: '#ffffff', a: '#7ff0ff', m: '#c9f3e0', b: '#ffe14d' },
]

const VERTEX = `
layout(location=0) in vec4 a_from; layout(location=1) in vec3 a_fromN;
layout(location=2) in vec4 a_to;   layout(location=3) in vec3 a_toN;
uniform mat3 u_turn; uniform vec2 u_fit, u_pointer; uniform float u_mix, u_time, u_dot, u_push;
out float v_tone, v_shade;
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){
  float r=hash(float(gl_VertexID%65521)+.5);
  float k=clamp(u_mix*1.8-r*.8,0.,1.); k=k*k*(3.-2.*k);           // points leave at different times, which gives the burst some depth
  vec3 p=mix(a_from.xyz,a_to.xyz,k), n=mix(a_fromN,a_toN,k);
  float tone=mix(a_from.w,a_to.w,k), fly=sin(k*3.14159);
  vec3 q=p*2.1+u_time*.25;
  p+=fly*(.12+.4*r)*vec3(sin(q.y+q.z*1.3),sin(q.z+q.x*1.7),sin(q.x+q.y*1.1));
  p+=n*.018*sin(tone*37.7-u_time*2.2)*(1.-fly);
  p=u_turn*p; n=normalize(u_turn*n+1e-4);
  float z=4.2-p.z;
  vec2 s=p.xy*4.2/z, d=s-u_pointer;
  float f=u_push*exp(-dot(d,d)*8.);                                 // points near the pointer are pushed aside
  s+=normalize(d+1e-4)*f*.24;
  gl_Position=vec4(s*u_fit,(z-2.)/5.*2.-1.,1.);
  float light=.5+.5*dot(n,normalize(vec3(-.5,.75,.55))), near=smoothstep(-1.2,1.1,p.z);
  v_shade=mix(.32,1.,near)*mix(.3,1.,light);
  v_tone=tone;
  gl_PointSize=u_dot*mix(.55,1.4,light)*mix(.65,1.3,near)*(1.+f*1.6);
}`

const FRAGMENT = `
in float v_tone, v_shade; uniform vec3 u_a, u_m, u_b; out vec4 o;
void main(){
  float a=smoothstep(.5,.3,length(gl_PointCoord-.5))*v_shade;
  if(a<.03) discard;
  float t=1.-cos(v_tone*6.2832);
  o=vec4((t<1.?mix(u_a,u_m,t):mix(u_m,u_b,t-1.))*a,a);
}`

/**
 * Build the shapes in a worker. A page on another site may not start our worker directly,
 * but it may start one of its own that imports ours, so try both before giving up.
 */
function buildInBackground(job, onShape, giveUp) {
  const url = new URL('./shapes.worker.js', import.meta.url).href
  const ways = [
    () => url,
    () => URL.createObjectURL(new Blob([`import ${JSON.stringify(url)}`], { type: 'text/javascript' })),
  ]
  const attempt = () => {
    const way = ways.shift()
    if (!way) return giveUp()
    try {
      const worker = new Worker(way(), { type: 'module' })
      worker.onmessage = ({ data }) => {
        onShape(data.key, data.points)
        if (data.key === job.order[job.order.length - 1]) worker.terminate()
      }
      worker.onerror = attempt
      worker.postMessage(job)
    } catch {
      attempt()
    }
  }
  attempt()
}

const HOLD = 5.5
const MORPH = 2

export const sculpture = {
  /** shape: which one to begin with */
  defaults: { onShape: () => {}, shape: 0 },
  create({ canvas, state, view, pointer, wake }) {
    const gl = glContext(canvas, { alpha: true })
    const use = program(gl, VERTEX, FRAGMENT)
    const count = view.w < 700 ? 70000 : 150000

    // Opening: the points lie flat until the first shape is ready
    const flat = new Float32Array(count * 7)
    for (let i = 0; i < count; i++) {
      const r = 2.4 * Math.sqrt(i / count)
      flat.set([r * Math.cos(i * 2.39996), -0.9, r * Math.sin(i * 2.39996), r, 0, 1, 0], i * 7)
    }
    const buffers = {}
    const upload = (key, points) => {
      buffers[key] = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[key])
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    }
    upload('flat', flat)

    const order = [...shapes.slice(state.shape), ...shapes.slice(0, state.shape)].map(s => s.key)
    const ready = (key, points) => {
      upload(key, points)
      if (key === order[0]) wake(4)
    }
    // No worker at all? Then build them here, one at a time with pauses, so the page never freezes for long
    buildInBackground({ count, order }, ready, () => order.forEach((key, i) => setTimeout(() => ready(key, builders[key](count)), i * 1500)))

    let from = 'flat'
    let index = -1 // the shape being formed
    let clock = HOLD // time since the last change began
    let wanted = state.shape
    let [yaw, pitch, spinX, spinY] = [0.6, 0.25, 0, 0]
    let grab = null
    let push = 0
    let color = { a: rgb(shapes[wanted].a), m: rgb(shapes[wanted].m), b: rgb(shapes[wanted].b) }
    const vao = gl.createVertexArray()

    const bind = (key, slot) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[key])
      const skip = key === 'lorenz' ? (Math.floor(view.t * 90) % FLOW) * 28 : 0
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 28, skip)
      gl.enableVertexAttribArray(slot + 1)
      gl.vertexAttribPointer(slot + 1, 3, gl.FLOAT, false, 28, skip + 16)
    }

    return {
      go(i) { wanted = i; clock = Math.max(clock, HOLD + MORPH) },
      press() { grab = { x: pointer.x, y: pointer.y } },
      release() { grab = null },
      frame(dt) {
        clock += dt
        const next = shapes[wanted].key
        if (clock > HOLD + (index < 0 ? 0 : MORPH) && buffers[next]) {
          if (index >= 0) from = shapes[index].key
          index = state.shape = wanted
          wanted = (index + 1) % shapes.length
          clock = 0
          state.onShape(index)
        }
        if (index < 0) return

        if (grab) {
          spinX = (pointer.x - grab.x) * 0.008
          spinY = (pointer.y - grab.y) * 0.008
          grab = { x: pointer.x, y: pointer.y }
          yaw += spinX
          pitch += spinY
        } else {
          spinX *= 0.94
          spinY *= 0.94
          yaw += spinX + dt * 0.32
          pitch += spinY + (0.28 + 0.16 * Math.sin(view.t * 0.23) - pitch) * dt * 0.8
        }
        push += ((pointer.over ? 1 : 0) - push) * Math.min(1, dt * 6)

        const s = shapes[index]
        const ease = Math.min(1, dt * 3)
        for (const k of ['a', 'm', 'b']) color[k] = color[k].map((v, i) => v + (rgb(s[k])[i] - v) * ease)

        const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
        const side = Math.min(view.w, view.h * 1.05)
        const fit = [(side / view.w) * 0.8, (side / view.h) * 0.8]

        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.bindVertexArray(vao)
        bind(from, 0)
        bind(s.key, 2)
        use({
          u_turn: [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy],
          u_fit: fit,
          u_pointer: [((pointer.x / view.w) * 2 - 1) / fit[0], (1 - (pointer.y / view.h) * 2) / fit[1]],
          u_push: push,
          u_mix: Math.min(1, clock / MORPH),
          u_time: view.t,
          u_dot: Math.max(1.6, side / 330) * view.dpr * (s.key === 'gyroid' ? 1.25 : 1),
          u_a: color.a,
          u_m: color.m,
          u_b: color.b,
        })
        gl.drawArrays(gl.POINTS, 0, count)
      },
    }
  },
}
