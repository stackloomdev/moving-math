// Turing patterns: two substances spread and react, and spots and stripes grow by themselves (Gray–Scott model)
import { fullscreen, glContext, rgb } from '../lib/gl.js'

const STEP = `
uniform sampler2D u_from; uniform vec2 u_feed; uniform vec4 u_brush; out vec4 o;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy), s=textureSize(u_from,0);
  #define AT(x,y) texelFetch(u_from,(p+ivec2(x,y)+s)%s,0).rg
  vec2 c=AT(0,0);
  vec2 l=(AT(1,0)+AT(-1,0)+AT(0,1)+AT(0,-1))*.2+(AT(1,1)+AT(-1,1)+AT(1,-1)+AT(-1,-1))*.05-c;
  float r=c.x*c.y*c.y;
  vec2 n=c+vec2(l.x-r+u_feed.x*(1.-c.x),.5*l.y+r-(u_feed.x+u_feed.y)*c.y);
  float d=distance(gl_FragCoord.xy,u_brush.xy);
  if(d<u_brush.z) n.y=mix(n.y,.85,u_brush.w*(1.-d/u_brush.z));
  o=vec4(clamp(n,0.,1.),0.,1.);
}`

const VIEW = `
uniform sampler2D u_from; uniform vec2 u_res; uniform vec3 u_ground, u_ink; out vec4 o;
float h(vec2 p){ return smoothstep(.1,.36,texture(u_from,p).g); }
void main(){
  vec2 p=gl_FragCoord.xy/u_res, e=1.3/vec2(textureSize(u_from,0));
  float a=h(p);
  vec3 n=normalize(vec3(h(p-vec2(e.x,0.))-h(p+vec2(e.x,0.)),h(p-vec2(0.,e.y))-h(p+vec2(0.,e.y)),.9));
  vec3 L=normalize(vec3(-.5,.65,.6));
  float l=dot(n,L), s=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),26.);
  vec3 c=mix(u_ground*(.8+.3*l),u_ink*(.75+.6*l),smoothstep(.35,.62,a));   // a raised edge between ground and ink
  c+=s*mix(.12,.5,a);
  c*=1.-.28*smoothstep(.0,.35,a)*(1.-smoothstep(.35,.5,a));
  o=vec4(c,1.);
}`

/** Feed rate F and kill rate k. A tiny change grows a different pattern */
export const recipes = { maze: [0.029, 0.057], coral: [0.0545, 0.062], spots: [0.0367, 0.0649], leopard: [0.034, 0.0618], holes: [0.039, 0.058] }
const TOUR = ['leopard', 'maze', 'coral', 'spots', 'holes']

export const turing = {
  defaults: { recipe: 'auto', ground: '#ffc800', ink: '#1d1208' },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas)
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    const [step, show] = [fullscreen(gl, STEP), fullscreen(gl, VIEW)]
    let dishes = []
    let size = [1, 1]
    let feed = [...recipes.leopard]
    let warm = 0

    function dish(w, h, data) {
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data)
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT)
      const frame = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      return { tex, frame }
    }

    function run(times, brush = [0, 0, 0, 0]) {
      gl.viewport(0, 0, ...size)
      for (let i = 0; i < times; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dishes[1].frame)
        gl.bindTexture(gl.TEXTURE_2D, dishes[0].tex)
        step({ u_feed: feed, u_brush: brush })
        dishes.reverse()
      }
    }

    return {
      resize() {
        const next = [Math.round(view.w / 2.6), Math.round(view.h / 2.6)]
        if (dishes.length && Math.abs(next[0] - size[0]) < 8 && Math.abs(next[1] - size[1]) < 8) return
        dishes.forEach(d => { gl.deleteTexture(d.tex); gl.deleteFramebuffer(d.frame) })
        size = next
        const [w, h] = size
        const data = new Float32Array(w * h * 4)
        for (let i = 0; i < w * h; i++) data[i * 4] = 1
        for (let n = 0; n < (w * h) / 700; n++) { // scatter some seeds
          const [cx, cy, r] = [Math.random() * w, Math.random() * h, 2 + Math.random() * 3]
          for (let y = Math.max(0, cy - r) | 0; y < Math.min(h, cy + r); y++)
            for (let x = Math.max(0, cx - r) | 0; x < Math.min(w, cx + r); x++) data[(y * w + x) * 4 + 1] = 0.6
        }
        dishes = [dish(w, h, data), dish(w, h, null)]
        warm = 40
      },
      frame(dt) {
        const goal = recipes[state.recipe === 'auto' ? TOUR[Math.floor(view.t / 14) % TOUR.length] : state.recipe]
        feed = feed.map((v, i) => v + (goal[i] - v) * Math.min(1, dt * 0.8))
        const k = size[0] / view.w
        const auto = !pointer.over && !pointer.hands
        const a = view.t * 0.7
        const brush = auto
          ? [size[0] * (0.5 + 0.42 * Math.sin(a)), size[1] * (0.5 + 0.42 * Math.sin(a * 1.31 + 1)), 5, 0.5]
          : [pointer.x * k, size[1] - pointer.y * k, pointer.over && (!pointer.hands || pointer.down) ? 9 : 0, 0.7]
        run(warm > 0 ? 70 : 14, brush) // fast-forward at the start so a pattern shows up quickly
        warm--
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.bindTexture(gl.TEXTURE_2D, dishes[0].tex)
        show({ u_res: [canvas.width, canvas.height], u_ground: rgb(state.ground), u_ink: rgb(state.ink) })
      },
    }
  },
}
