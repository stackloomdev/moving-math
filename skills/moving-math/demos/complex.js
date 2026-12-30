// Coloring a complex function: hue is direction, light and dark bands are size.
// White dots are where it equals zero, black dots are where it blows up
import { fullscreen, glContext, rampTexture } from '../lib/gl.js'

const SHADER = `
uniform vec2 u_res, u_zero[3], u_pole[2]; uniform float u_time, u_dot; uniform sampler2D u_ramp; out vec4 o;
vec2 mul(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
vec2 div(vec2 a,vec2 b){ return vec2(dot(a,b),a.y*b.x-a.x*b.y)/dot(b,b); }
void main(){
  float side=min(u_res.x,u_res.y); vec2 z=(gl_FragCoord.xy*2.-u_res)/side*1.45, f=vec2(1.,0.);
  for(int i=0;i<3;i++) f=mul(f,z-u_zero[i]);
  for(int i=0;i<2;i++) f=div(f,z-u_pole[i]);
  float a=atan(f.y,f.x)/6.2831853, m=log2(length(f));
  vec3 c=texture(u_ramp,vec2(a+u_time*.03,.5)).rgb;
  float ring=fract(m*1.5-u_time*.35), ray=fract(a*12.+u_time*.36);
  c*=mix(.66,1.08,ring)*mix(.84,1.06,ray);                          // two sawtooth shadings overlap into glassy tiles
  vec2 g=vec2(m*1.5-u_time*.35,a*12.+u_time*.36), w=vec2(fwidth(m*1.5),min(fwidth(a*12.),fwidth(fract(a+.5)*12.)));
  vec2 l=abs(fract(g-.5)-.5)/max(w,1e-4);
  c=mix(c,vec3(1.),(1.-smoothstep(.4,1.5,min(l.x,l.y)))*.55*smoothstep(.6,.1,max(w.x,w.y)));
  float px=2.9/side;
  for(int i=0;i<3;i++){ float d=length(z-u_zero[i]); c=mix(c,vec3(.08,.03,.16),smoothstep(u_dot*1.35+px,u_dot*1.35,d)); c=mix(c,vec3(1.),smoothstep(u_dot+px,u_dot,d)); }
  for(int i=0;i<2;i++){ float d=length(z-u_pole[i]); c=mix(c,vec3(1.),smoothstep(u_dot*1.35+px,u_dot*1.35,d)); c=mix(c,vec3(.08,.03,.16),smoothstep(u_dot+px,u_dot,d)); }
  o=vec4(c,1.);
}`

export const complex = {
  heavy: true,
  maxDpr: 2,
  defaults: {},
  create({ canvas, view, pointer }) {
    const gl = glContext(canvas)
    const draw = fullscreen(gl, SHADER)
    rampTexture(gl, ['#ff3b4e', '#ff9a2e', '#ffe45e', '#39d39a', '#1ea7ff', '#5b3df5', '#e53fc4'], true)
    const home = [[-0.85, 0.45], [0.75, 0.6], [0.05, -0.8], [-0.25, -0.1], [0.95, -0.45]]
    let held = -1
    let now = home

    const at = () => {
      const side = Math.min(view.w, view.h)
      return [((pointer.x * 2 - view.w) / side) * 1.45, ((view.h - pointer.y * 2) / side) * 1.45]
    }
    const nearest = p => now.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])).reduce((best, d, i, all) => (d < all[best] ? i : best), 0)

    return {
      press() { held = nearest(at()) },
      release() { held = -1 },
      frame(dt) {
        if (held >= 0) home[held] = at()
        // Previews can't be dragged, so the nearest dot drifts towards the pointer instead
        const lure = pointer.over && !pointer.hands ? [nearest(at()), at()] : null
        now = home.map((p, i) => {
          const sway = i === held ? 0 : 0.13
          const goal = lure?.[0] === i ? lure[1] : [p[0] + sway * Math.sin(view.t * (0.31 + i * 0.07) + i * 2), p[1] + sway * Math.cos(view.t * (0.27 + i * 0.06) + i)]
          const ease = i === held ? 1 : 1 - Math.exp(-dt * 5)
          return now[i].map((v, k) => v + (goal[k] - v) * ease)
        })
        gl.viewport(0, 0, canvas.width, canvas.height)
        draw({ u_res: [canvas.width, canvas.height], u_time: view.t, u_zero: now.slice(0, 3).flat(), u_pole: now.slice(3).flat(), u_dot: pointer.hands ? 0.032 : 0.042 })
      },
    }
  },
}
