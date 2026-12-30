// A tiny WebGL2 toolbox: compile shaders, pass uniforms, fill the canvas, draw thousands of balls, orbit a camera

const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n'

export function glContext(canvas, options) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', ...options })
  if (!gl) throw new Error('This device does not support WebGL2')
  return gl
}

/** Returns use(values). Uniforms are passed by name; their types are looked up for you. */
export function program(gl, vertex, fragment) {
  const p = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, HEAD + source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))

  const uniforms = {}
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const { name, type } = gl.getActiveUniform(p, i)
    uniforms[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), type }
  }
  return function use(values = {}) {
    gl.useProgram(p)
    for (const name in values) {
      const u = uniforms[name]
      const v = values[name]
      if (!u) continue
      if (u.type === gl.FLOAT) typeof v === 'number' ? gl.uniform1f(u.at, v) : gl.uniform1fv(u.at, v)
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v)
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v)
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v)
      else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.at, false, v)
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, v)
      else gl.uniform1i(u.at, v)
    }
  }
}

/** One triangle that covers the canvas, so the fragment shader decides every pixel. */
export function fullscreen(gl, fragment) {
  const use = program(gl, 'void main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0.,1.);}', fragment)
  const vao = gl.createVertexArray()
  return values => {
    use(values)
    gl.bindVertexArray(vao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/**
 * Thousands of glossy balls at once. const balls = marbles(gl), then in every frame balls(camera, data).
 * data is a Float32Array with eight numbers for each: x, y, z, radius, red, green, blue, opacity. The camera is flat() or orbit()
 */
export function marbles(gl) {
  const use = program(gl, `
layout(location=0) in vec4 a_ball; layout(location=1) in vec4 a_color; uniform mat4 u_view; uniform float u_px; out vec4 v_color;
void main(){ gl_Position=u_view*vec4(a_ball.xyz,1.); gl_PointSize=a_ball.w*u_px*1.06/gl_Position.w; v_color=a_color; }`, `
in vec4 v_color; out vec4 o;
void main(){
  vec2 q=(gl_PointCoord*2.-1.)*vec2(1.06,-1.06); float r=length(q), edge=(1.-r)/fwidth(r)+.5; if(edge<=0.) discard;
  vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
  float light=.5+.5*dot(n,normalize(vec3(-.55,.75,.5))), shine=pow(max(dot(n,normalize(vec3(-.35,.5,.8))),0.),42.);
  o=vec4(v_color.rgb*(.22+.98*light*light)+shine*.8+v_color.rgb*pow(1.-n.z,3.)*.25,v_color.a*min(edge,1.));
}`)
  const vao = gl.createVertexArray()
  const buffer = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  for (const slot of [0, 1]) {
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 32, slot * 16)
  }
  return (camera, data, count = data.length / 8) => {
    use({ u_view: camera, u_px: Math.hypot(camera[1], camera[5], camera[9]) * gl.drawingBufferHeight })
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.POINTS, 0, count)
  }
}

/** No camera at all: x and y in CSS pixels from the top left corner, and a larger z lies in front (-1000 to 1000) */
export const flat = (w, h) => new Float32Array([2 / w, 0, 0, 0, 0, -2 / h, 0, 0, 0, 0, -0.001, 0, -1, 1, 0, 1])

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

// Mix colors in OKLab so the midpoints stay vivid instead of going gray
const linear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gamma = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
function toLab(hex) {
  const [r, g, b] = rgb(hex).map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(c => Math.min(1, Math.max(0, gamma(Math.max(0, c)))))
}

/** A gradient: returns t => [r, g, b] for t from 0 to 1. With loop, the end joins the start. */
export function ramp(colors, loop = false) {
  const labs = colors.map(toLab)
  if (loop) labs.push(labs[0])
  return t => {
    const x = Math.min(0.99999, Math.max(0, t)) * (labs.length - 1)
    const i = Math.floor(x)
    return fromLab(labs[i].map((c, k) => c + (labs[i + 1][k] - c) * (x - i)))
  }
}

export function rampTexture(gl, colors, loop = false) {
  const at = ramp(colors, loop)
  const data = new Uint8Array(512 * 4)
  for (let i = 0; i < 512; i++) data.set([...at(i / (loop ? 512 : 511)).map(c => Math.round(c * 255)), 255], i * 4)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, loop ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

/** A camera orbiting the origin: yaw turns, pitch looks down, dist backs off, lift raises the point it looks at. */
export function orbit(aspect, { yaw, pitch, dist, fov = 0.7, lift = 0 }) {
  const f = 1 / Math.tan(fov / 2)
  const [n, r] = [0.1, 80]
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  const d = dist * Math.max(1, 1.1 / aspect)
  const v = [
    cy, sp * sy, -cp * sy, 0,
    0, cp, sp, 0,
    sy, -sp * cy, cp * cy, 0,
    0, -lift * cp, -lift * sp - d, 1,
  ]
  const p = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++) out[c * 4 + i] += p[k * 4 + i] * v[c * 4 + k]
  return out
}
