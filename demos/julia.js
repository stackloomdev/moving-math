// Julia sets: apply z → z² + c to every point again and again, and see how soon it flies away
import { fullscreen, glContext, rampTexture } from '../lib/gl.js'

const SHADER = `
uniform vec2 u_res, u_c; uniform float u_time, u_map; uniform sampler2D u_ramp; uniform vec3 u_deep, u_glow;
out vec4 o;
vec3 paint(vec2 z, vec2 c, vec2 dz, float grow){
  float n=0., m=0., trap=9.;
  for(int i=0;i<260;i++){
    dz=2.*vec2(z.x*dz.x-z.y*dz.y,z.x*dz.y+z.y*dz.x)+vec2(grow,0.);
    if(abs(dz.x)+abs(dz.y)>1e15) dz*=1e-15;
    z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
    m=dot(z,z);
    trap=min(trap,abs(length(z)-.38+.12*sin(u_time*.4)));
    if(m>4096.) break;
    n+=1.;
  }
  if(m<=4096.) return mix(u_deep,u_glow,exp(-trap*11.));
  float s=n-log2(log2(m))+4.;                                      // smooth escape count
  vec2 u=normalize(vec2(z.x*dz.x+z.y*dz.y,z.y*dz.x-z.x*dz.y));     // treat the potential as terrain and light it by its slope
  float lit=(dot(u,normalize(vec2(-.6,.8)))+1.15)/2.15;
  vec3 k=texture(u_ramp,vec2(log2(s+1.)*.36-u_time*.012,.5)).rgb;
  k*=.42+.78*lit; k+=pow(lit,14.)*.28;
  return mix(k,u_deep,smoothstep(70.,240.,n));
}
void main(){
  vec2 p=gl_FragCoord.xy; vec3 sum=vec3(0.);
  if(p.x>u_res.x-u_map*1.15 && p.y<u_map && u_map>0.){             // the map in the corner: the Mandelbrot set
    vec2 q=(vec2(p.x-u_res.x+u_map*1.15,p.y)/u_map-vec2(.79,.5))*2.5;
    vec3 k=paint(vec2(0.),q,vec2(0.),1.);
    float d=length(q-u_c), w=2.5/u_map;
    k=mix(k,vec3(1.),smoothstep(.075+w,.075,d)); k=mix(k,vec3(.9,.1,.1),smoothstep(.05+w,.05,d));
    o=vec4(k,1.); return;
  }
  float a=.15*sin(u_time*.07); mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<2;i++){
    vec2 z=R*((p+vec2(i)*.5-.25)*2.-u_res)/min(u_res.x,u_res.y)*1.02;
    sum+=paint(z,u_c,vec2(1.,0.),0.);
  }
  o=vec4(sum/2.,1.);
}`

export const julia = {
  heavy: true,
  maxDpr: 1.5,
  defaults: { auto: true, map: false },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas)
    const draw = fullscreen(gl, SHADER)
    rampTexture(gl, ['#05242e', '#0b6b72', '#8fd6c4', '#fff3d9', '#ffb35c', '#e8502e', '#7d1538'], true)
    let c = [-0.76, 0.12]
    let held = null

    /** Which c a position on the canvas stands for */
    const pick = () => [(pointer.x / view.w) * 2.6 - 2, 1.25 - (pointer.y / view.h) * 2.5]

    return {
      set: patch => { if (patch.auto) held = null },
      frame(dt) {
        if (pointer.hands ? pointer.down : pointer.over) held = pick()
        else if (!pointer.hands) held = null
        // Left alone, c strolls along the rim of the Mandelbrot set's main body, where the patterns change most
        const a = view.t * 0.085 + 2.2
        const edge = 1.012 + 0.012 * Math.sin(view.t * 0.31)
        const auto = [edge * (Math.cos(a) / 2 - Math.cos(2 * a) / 4), edge * (Math.sin(a) / 2 - Math.sin(2 * a) / 4)]
        const goal = held ?? auto
        const ease = 1 - Math.exp(-dt * 5)
        c = c.map((v, i) => v + (goal[i] - v) * ease)
        state.c = c
        gl.viewport(0, 0, canvas.width, canvas.height)
        draw({
          u_res: [canvas.width, canvas.height], u_c: c, u_time: view.t,
          u_map: pointer.hands ? Math.min(view.w, view.h) * 0.28 * view.dpr : 0,
          u_deep: [0.02, 0.07, 0.1], u_glow: [0.95, 0.45, 0.25],
        })
      },
    }
  },
}
