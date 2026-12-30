// Chaos: thousands of double pendulums let go together, each starting a hair apart.
// Colors multiply on white paper: stacked they turn black, apart each shows its own hue, like light through a prism
import { glContext, program, rampTexture } from '../lib/gl.js'

const COLOR = `
uniform sampler2D u_ramp; uniform float u_fade; in float v_hue, v_strong; out vec4 o;
void main(){ o=vec4(mix(vec3(1.),texture(u_ramp,vec2(v_hue,.5)).rgb,v_strong*u_fade),1.); }`
const ROUND = COLOR.replace('void main(){', 'void main(){ if(length(gl_PointCoord-.5)>.5) discard;')

const SHEET = `
layout(location=0) in vec3 a_p; uniform vec2 u_scale, u_shift; uniform float u_count, u_strong, u_skip;
out float v_hue, v_strong;
void main(){
  gl_Position=vec4(a_p.xy*u_scale+u_shift,0.,1.);
  v_hue=float(max(gl_VertexID-int(u_skip),0)/int(2.-u_skip))/u_count;
  v_strong=u_strong*exp(-a_p.z*26.);                               // the further apart two neighbors are, the thinner the cloth between them
}`

const LINE = `
layout(location=0) in vec3 a_elbow; layout(location=1) in vec3 a_hand;
uniform vec2 u_scale, u_shift, u_px; uniform float u_total, u_wide, u_strong;
out float v_hue, v_strong;
void main(){
  bool low=gl_VertexID>5; int k=gl_VertexID%6;
  vec2 a=(low?a_elbow.xy:vec2(0.))*u_scale, b=(low?a_hand.xy:a_elbow.xy)*u_scale;
  vec2 d=(b-a)/u_px, n=normalize(vec2(-d.y,d.x))*u_wide*u_px;
  float s=(k==1||k==2||k==4)?1.:0., t=(k==0||k==1||k==3)?-1.:1.;
  gl_Position=vec4(mix(a,b,s)+n*t+u_shift,0.,1.);
  v_hue=float(gl_InstanceID)/u_total; v_strong=u_strong;
}`

const DOT = `
layout(location=0) in vec3 a_p; uniform vec2 u_scale, u_shift; uniform float u_count, u_size;
out float v_hue, v_strong;
void main(){ gl_Position=vec4(a_p.xy*u_scale+u_shift,0.,1.); gl_PointSize=u_size; v_hue=float(gl_VertexID)/u_count; v_strong=.95; }`

const G = 9.8
const CYCLE = 14
const FADE = 0.25
/** Equations of motion. s holds: upper angle, lower angle, upper speed, lower speed */
export function accelerate(s, i, out) {
  const [a, b, va, vb] = [s[i], s[i + 1], s[i + 2], s[i + 3]]
  const d = a - b
  const [sd, cd] = [Math.sin(d), Math.cos(d)]
  const m = 3 - Math.cos(2 * d)
  out[0] = va
  out[1] = vb
  out[2] = (-3 * G * Math.sin(a) - G * Math.sin(a - 2 * b) - 2 * sd * (vb * vb + va * va * cd)) / m
  out[3] = (2 * sd * (2 * va * va + 2 * G * Math.cos(a) + vb * vb * cd)) / m
}

export const pendulum = {
  defaults: { spread: 0.09, angle: 2.2 },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true })
    const count = view.w < 500 ? 1600 : 3000
    const every = 10
    const [sheet, line, dot] = [program(gl, SHEET, COLOR), program(gl, LINE, COLOR), program(gl, DOT, ROUND)]
    rampTexture(gl, ['#ff1f5a', '#ff6a00', '#ffd400', '#1fc46b', '#00a8ff', '#5b2bff', '#d61fd0'])

    const s = new Float64Array(count * 4)
    const mesh = new Float32Array(count * 6) // per pendulum: elbow xyz, hand xyz; z holds the gap to the next pendulum
    const fan = new Float32Array((count + 1) * 3)
    const [meshBuffer, fanBuffer] = [gl.createBuffer(), gl.createBuffer()]
    let age = 0

    /** Back to the start. It fades in, except while someone sets the start by hand: then it has to stay in sight */
    function restart(byHand = false) {
      for (let i = 0; i < count; i++) {
        const off = (i / count - 0.5) * state.spread
        s.set([state.angle + off, state.angle + 0.55 + off, 0, 0], i * 4)
      }
      age = byHand ? FADE : 0
    }
    restart()

    const [k1, k2, k3, k4, tmp] = Array.from({ length: 5 }, () => new Float64Array(4))
    function step(h) {
      for (let i = 0; i < count * 4; i += 4) {
        accelerate(s, i, k1)
        for (let j = 0; j < 4; j++) tmp[j] = s[i + j] + (k1[j] * h) / 2
        accelerate(tmp, 0, k2)
        for (let j = 0; j < 4; j++) tmp[j] = s[i + j] + (k2[j] * h) / 2
        accelerate(tmp, 0, k3)
        for (let j = 0; j < 4; j++) tmp[j] = s[i + j] + k3[j] * h
        accelerate(tmp, 0, k4)
        for (let j = 0; j < 4; j++) s[i + j] += ((k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) * h) / 6
      }
    }

    const attribute = (slot, buffer, stride, offset, each = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, stride, offset)
      gl.vertexAttribDivisor(slot, each)
    }

    return {
      restart,
      set: patch => { if (patch.spread || patch.angle) restart(true) },
      frame(dt) {
        const center = [view.w / 2, view.h * 0.47]
        if (pointer.down) { // drag to choose the starting angle, let go to start
          state.angle = Math.atan2(pointer.x - center[0], pointer.y - center[1])
          restart(true)
        } else {
          age += dt
          for (let k = 0; k < 2; k++) step((dt * (age < 2.5 ? 0.95 : 0.6)) / 2)
          if (age > CYCLE) restart()
        }

        for (let i = 0; i < count; i++) {
          const [a, b] = [s[i * 4], s[i * 4 + 1]]
          const [ex, ey] = [Math.sin(a), -Math.cos(a)]
          mesh.set([ex, ey, 0, ex + Math.sin(b), ey - Math.cos(b), 0], i * 6)
        }
        let apart = 0
        for (let i = 0; i < count - 1; i++) {
          const [p, q] = [i * 6, i * 6 + 6]
          mesh[p + 2] = Math.hypot(mesh[p] - mesh[q], mesh[p + 1] - mesh[q + 1])
          mesh[p + 5] = Math.hypot(mesh[p + 3] - mesh[q + 3], mesh[p + 4] - mesh[q + 4])
          fan.set([mesh[p], mesh[p + 1], mesh[p + 2]], (i + 1) * 3)
          apart += mesh[p + 2]
        }
        // The messier it gets, the fainter the upper arms. Otherwise thousands of lines pile up into a black disk
        const calm = 1 / (1 + ((apart / count) * 70) ** 2)
        gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer)
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW)
        gl.bindBuffer(gl.ARRAY_BUFFER, fanBuffer)
        gl.bufferData(gl.ARRAY_BUFFER, fan, gl.DYNAMIC_DRAW)

        const unit = Math.min(view.w, view.h) * 0.242
        const common = {
          u_scale: [(unit / view.w) * 2, (unit / view.h) * 2],
          u_shift: [0, 1 - (center[1] / view.h) * 2],
          u_fade: Math.min(1, age / FADE) * Math.min(1, Math.max(0, (CYCLE - age) / 1.4)),
        }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(1, 1, 1, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.DST_COLOR, gl.ZERO)

        gl.disableVertexAttribArray(1)
        attribute(0, fanBuffer, 12, 0)
        sheet({ ...common, u_count: count, u_strong: 0.34 * calm, u_skip: 1 })
        gl.drawArrays(gl.TRIANGLE_FAN, 0, count)
        attribute(0, meshBuffer, 12, 0)
        sheet({ ...common, u_count: count, u_strong: 0.5, u_skip: 0 })
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, count * 2 - 2)

        attribute(0, meshBuffer, 24 * every, 0, 1)
        attribute(1, meshBuffer, 24 * every, 12, 1)
        line({ ...common, u_total: count / every, u_px: [2 / view.w, 2 / view.h], u_wide: 1.2, u_strong: 0.4 * calm })
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count / every)
        line({ u_strong: 0.12 + 0.28 * calm })
        gl.drawArraysInstanced(gl.TRIANGLES, 6, 6, count / every)

        gl.disableVertexAttribArray(1)
        attribute(0, meshBuffer, 24, 12)
        dot({ ...common, u_count: count, u_size: (3.2 + 1.8 * (1 - calm)) * view.dpr })
        gl.drawArrays(gl.POINTS, 0, count)
      },
    }
  },
}
