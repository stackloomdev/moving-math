// A hyperbolic tiling: every tile is the same size, they just look smaller near the rim, so you never reach the edge
import { fullscreen, glContext, rgb } from '../lib/gl.js'

const SHADER = `
const float PI=3.14159265;
uniform vec2 u_res, u_a, u_b; uniform float u_p, u_q, u_time; uniform vec3 u_col[6]; out vec4 o;
vec2 mul(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
vec2 div(vec2 a,vec2 b){ return vec2(dot(a,b),a.y*b.x-a.x*b.y)/dot(b,b); }
vec3 paint(vec2 frag){
  float side=min(u_res.x,u_res.y), px=2.1/side;
  vec2 s=(frag*2.-u_res)/side*1.05; float r=length(s);
  if(r>1.) return mix(u_col[4],u_col[5],smoothstep(1.03+px,1.03,r));
  vec2 z=div(mul(u_a,s)+u_b,mul(vec2(u_b.x,-u_b.y),s)+vec2(u_a.x,-u_a.y));
  float A=PI/u_p, B=PI/u_q, k=1./sqrt(cos(B)*cos(B)-sin(A)*sin(A)), C=cos(B)*k, R=sin(A)*k, flip=0.;
  for(int i=0;i<60;i++){                                            // reflect over and over until the point folds back into one small triangle
    float t=atan(z.y,z.x); t-=floor(t/(2.*A)+.5)*2.*A;
    if(t<0.){ t=-t; flip+=1.; }
    z=length(z)*vec2(cos(t),sin(t));
    vec2 d=z-vec2(C,0.); float q=dot(d,d);
    if(q>=R*R) break;
    z=vec2(C,0.)+d*R*R/q; flip+=1.;
  }
  float m=1.-dot(z,z), t=atan(z.y,z.x), l=length(z);
  float edge=asinh(abs(dot(z-vec2(C,0.),z-vec2(C,0.))-R*R)/(R*m));  // hyperbolic distance to each side
  float spoke=asinh(2.*l*sin(A-t)/m), axis=asinh(2.*z.y/m), core=2.*atanh(l);
  float w=px*2./(1.-r*r), side2=mod(flip,2.);
  float tide=.5+.5*sin(2.*atanh(r)*1.15-u_time*.9);
  vec3 a=mix(u_col[0],u_col[1],tide), b=mix(u_col[2],u_col[3],tide);
  vec3 c=mix(a,b,side2);
  float petal=core-(.62+.2*cos(t*u_p));
  c=mix(c,mix(b,a,side2),smoothstep(w,-w,petal));
  c=mix(c,u_col[4],smoothstep(.045+w,.045,abs(petal)));
  c=mix(c,u_col[4],smoothstep(.05+w,.05,edge));
  c=mix(c,u_col[5],smoothstep(.17+w,.17,core));
  c=mix(c,u_col[4],smoothstep(.04+w,.04,abs(core-.17)));
  c=mix(c,mix(mix(a,b,.5),u_col[4],.35),smoothstep(.12,.7,w));      // where tiles get too small to see, blend to an average so nothing flickers
  return c*(1.-.35*smoothstep(.8,1.,r));
}
void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++) s+=paint(gl_FragCoord.xy+vec2(i&1,i>>1)*.5-.25); o=vec4(s/4.,1.); }`

// On the disk, moving and turning can both be written as a pair of complex numbers (a, b).
// Doing one after the other is multiplication
const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]
const conj = x => [x[0], -x[1]]
const add = (x, y) => [x[0] + y[0], x[1] + y[1]]
const compose = ([a, b], [c, d]) => {
  const p = add(mul(a, c), mul(b, conj(d)))
  const q = add(mul(a, d), mul(b, conj(c)))
  const n = Math.sqrt(Math.max(1e-9, p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2)) // normalize so errors don't pile up
  return [p.map(v => v / n), q.map(v => v / n)]
}
const shift = p => {
  const n = Math.sqrt(1 - p[0] ** 2 - p[1] ** 2)
  return [[1 / n, 0], [p[0] / n, p[1] / n]]
}
const turn = angle => [[Math.cos(angle / 2), Math.sin(angle / 2)], [0, 0]]

export const hyperbolic = {
  heavy: true,
  maxDpr: 1.5,
  defaults: { tiling: '7,3', colors: ['#ff7a45', '#ffd08a', '#0d6e78', '#10b0a4', '#0b2230', '#fff4e2'] },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas)
    const draw = fullscreen(gl, SHADER)
    let move = [[1, 0], [0, 0]]
    let held = null

    const at = () => {
      const side = Math.min(view.w, view.h)
      const p = [((pointer.x * 2 - view.w) / side) * 1.05, ((view.h - pointer.y * 2) / side) * 1.05]
      const r = Math.hypot(...p)
      return r > 0.93 ? p.map(v => (v / r) * 0.93) : p
    }

    /** Numbers grow as we travel, so use the pattern's symmetry to hop back to the middle. The picture looks the same */
    function recentre([P, Q]) {
      const [A, B] = [Math.PI / P, Math.PI / Q]
      const k = 1 / Math.sqrt(Math.cos(B) ** 2 - Math.sin(A) ** 2)
      const [C, R] = [Math.cos(B) * k, Math.sin(A) * k]
      const half = compose(compose(shift([C - R, 0]), turn(Math.PI)), shift([R - C, 0]))
      for (let i = 0; i < 24; i++) {
        const [a, b] = move
        const n = a[0] ** 2 + a[1] ** 2
        const w = mul(b, a).map(v => v / n)
        const sector = Math.round(Math.atan2(w[1], w[0]) / (2 * A))
        if (sector) move = compose(turn(-sector * 2 * A), move)
        else if ((w[0] - C) ** 2 + w[1] ** 2 < R * R) move = compose(half, move)
        else break
      }
    }

    return {
      set: patch => { if (patch.tiling) move = [[1, 0], [0, 0]] },
      press() { held = at() },
      release() { held = null },
      frame(dt) {
        if (held) {
          const now = at()
          move = compose(move, compose(shift(held), shift(now.map(v => -v))))
          held = now
        } else {
          const a = view.t * 0.11
          const speed = pointer.over && !pointer.hands ? 0.55 : 0.2
          const way = pointer.over && !pointer.hands ? at() : [Math.cos(a), Math.sin(a * 1.3)]
          move = compose(move, shift(way.map(v => v * dt * speed)))
        }
        const pq = state.tiling.split(',').map(Number)
        recentre(pq)
        gl.viewport(0, 0, canvas.width, canvas.height)
        draw({ u_res: [canvas.width, canvas.height], u_a: move[0], u_b: move[1], u_p: pq[0], u_q: pq[1], u_time: view.t, u_col: state.colors.flatMap(rgb) })
      },
    }
  },
}
