// Rainbow: a raindrop sends sunlight back at up to 42 degrees, and shines brightest right there. So the drops that send
// their color to one pair of eyes lie on a cone. From its tip a cone is a circle, from anywhere else it is a horn
import { glContext, orbit, program, rampTexture, rgb } from '../lib/gl.js'

const DEG = Math.PI / 180
const TAU = Math.PI * 2

/** How far off the way it came a ray leaves a round drop, in degrees. b: how far off center it hits, 0 to 1. n: how strongly water bends that color */
const turn = (b, n) => (4 * Math.asin(b / n) - 2 * Math.asin(b)) / DEG
/** The largest turn. Rays crowd there, so this is where the drop shines */
const rim = n => Math.max(...Array.from({ length: 4001 }, (_, i) => turn(i / 4000, n)))
const [RED, VIOLET] = [rim(1.3314), rim(1.3436)]
/** The colors are drawn this many times wider than in the sky, or they would be a thin line */
const WIDER = 3
const BAND = (RED - VIOLET) * WIDER

/* ---- The place. The rain reaches as far as 1, and everything is measured from the person's eyes ---- */
const SUN = 10 * DEG // how high the sun stands
const EYE = 0.11 // how high the eyes are above the ground
const CLIMB = 0.85 // how much higher the pole can lift them
const HEAD = 0.32 // the size of the head, compared to EYE
const FAR = 0.55 // the camera turns around a point this far down the axis of the cone
const DROPS = 90000
const DIM = 14 // one in so many drops is drawn even when it sends no color

/* ---- The tour: a while in the person's eye, then once around the person, slowly at both ends and in front ---- */
const [STAY, TRIP] = [3.6, 14]
const around = clock => {
  const s = Math.max(0, clock - STAY) / TRIP
  return TAU * s - 0.3 * Math.sin(2 * TAU * s) - 0.1 * Math.sin(4 * TAU * s)
}
/** The angle between a camera and the one spot from which the drops line up */
const off = (yaw, pitch) => Math.acos(Math.min(1, Math.cos(pitch) * Math.cos(yaw) * Math.cos(SUN) + Math.sin(pitch) * Math.sin(SUN)))
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const mix = (a, b, s) => a + (b - a) * s

/* ---- Shaders ---- */
const RAIN = `
uniform mat4 u_view; uniform vec3 u_eye, u_sun; uniform vec2 u_lens; uniform float u_time, u_floor, u_px, u_bead, u_out; uniform sampler2D u_ramp;
uint stir(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; return x^(x>>16); }
vec3 dice(int i){ uint a=stir(uint(i)+1u), b=stir(a+0x9e3779b9u), c=stir(b+0x9e3779b9u); return vec3(a,b,c)/4294967295.; }
const float TOP=.76, DEEP=1.76, FALL=.047;
float gone(vec3 h){ return fract(h.y+u_time*FALL)*DEEP; }                  // how far this drop has fallen
vec3 rain(vec3 h){ return vec3(h.x*1.56-.78,TOP-gone(h),.06-h.z*1.06); }   // where it is, seen from the eyes
float band(vec3 p){ return (${RED.toFixed(3)}-degrees(acos(clamp(dot(normalize(p),u_sun),-1.,1.))))/${BAND.toFixed(3)}; } // which color it sends there: 0 red, 1 violet
float lit(vec3 p,float t){ float r=length(p); return smoothstep(-.06,.03,t)*(1.-smoothstep(.9,1.12,t))*smoothstep(1.,.93,r)*smoothstep(.13,.32,r)*smoothstep(0.,.02,p.y+u_floor); }
vec3 hue(float t){ return texture(u_ramp,vec2(clamp(t,0.,1.),.5)).rgb; }
const vec4 NOWHERE=vec4(2.,2.,2.,1.);`

/** The drops that send color, or with u_dim every so many-th drop as a plain streak of rain */
const DROP = `${RAIN}
uniform float u_dim; out vec2 v_uv; out vec3 v_c; out float v_far;
void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1., size;
  vec3 p=rain(dice(gl_InstanceID*int(max(u_dim,1.)))); float t=band(p);
  vec4 c=u_view*vec4(p+u_eye,1.); float least=u_px*c.w/u_lens.y;
  if(u_dim>0.){
    size=vec2(max(.0022,1.1*least),max(.012,3.*least))*smoothstep(1.,.9,length(p.xz))*smoothstep(0.,.02,p.y+u_floor)*smoothstep(.2,.5,c.w);
    v_c=vec3((.45+.55*smoothstep(.8,1.2,t))*(1.-.4*u_out));                // inside the bow the sky really is brighter
  } else { size=vec2(u_bead*lit(p,t)*smoothstep(.1,.3,c.w)); v_c=hue(t); }
  c.xy+=q*size*u_lens;
  gl_Position=size.x>0.?c:NOWHERE;
  v_uv=q; v_far=c.w;
}`

const GLOSS = `
const vec3 L=vec3(-.473,.71,.52);
float shade(vec3 n){ float d=.5+.5*dot(n,L); return d*d; }
float shine(vec3 n,float k){ return pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),k); }`

const BEAD = `${GLOSS}
uniform vec3 u_back; uniform vec2 u_fog; uniform float u_dim; in vec2 v_uv; in vec3 v_c; in float v_far; out vec4 o;
void main(){
  float r=length(v_uv), e=fwidth(r); if(r>1.) discard;
  vec3 n=vec3(v_uv,sqrt(max(0.,1.-r*r))), c=mix(u_back,vec3(1.),v_c);
  if(u_dim==0.) c=v_c*(.42+.72*shade(n)+.45*pow(max(dot(n,vec3(.488,-.759,.38)),0.),3.))+shine(n,60.)*.9; // the glow at the far side is light that went through
  o=vec4(mix(c,u_back,smoothstep(u_fog.x,u_fog.y,v_far)*.75),smoothstep(1.,1.-1.5*e,r));
}`

/** The light: white and parallel from the sun to a drop (u_white 1), then in color from the drop to the eyes (u_white 0) */
const BEAM = `${RAIN}
uniform float u_white, u_step, u_strong; out vec4 v_c;
void main(){
  vec3 p=rain(dice(gl_InstanceID*int(u_step))); float t=band(p), on=lit(p,t), wide=1., far=gl_VertexID<2?1.:0.;
  vec4 c=u_view*vec4(p+u_eye,1.), way=u_view*vec4(mix(-p,-u_sun*2.2,u_white),0.);
  vec2 d=(way.xy*c.w-c.xy*way.w)/u_lens; d=normalize(vec2(-d.y,d.x)+1e-6);
  c+=way*far;
  c.xy+=d*(gl_VertexID%2==0?1.:-1.)*u_bead*on*u_lens*(u_white>0.?.55:1.-far);
  gl_Position=on>.01?c:NOWHERE;
  v_c=vec4(mix(hue(t),vec3(1.),u_white),on*u_out*u_strong*(1.-far*u_white));
}`
const PLAIN = 'in vec4 v_c; out vec4 o; void main(){ o=v_c; o.a*=smoothstep(.1,.5,1./gl_FragCoord.w); }' // light that grazes the camera fades

/** Where a drop has just hit the ground */
const RIPPLE = `${RAIN}
out vec2 v_uv; out float v_a;
void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec3 h=dice(gl_InstanceID*${DIM}), p=rain(h);
  float age=(gone(h)-TOP-u_floor)/(FALL*DEEP)/1.6; p.y=-u_floor;
  v_uv=q; v_a=(1.-age)*smoothstep(1.,.9,length(p.xz))*(1.-.35*u_out);
  p.xz+=q*(.008+.035*age);
  gl_Position=age>0.&&age<1.&&v_a>0.?u_view*vec4(p+u_eye,1.):NOWHERE;
}`
const RING = 'in vec2 v_uv; in float v_a; out vec4 o; void main(){ float r=length(v_uv), e=max(fwidth(r)*1.1,.1); o=vec4(1.,1.,1.,v_a*smoothstep(e,e*.4,abs(r-.86))); }'

/** The person: a wooden peg doll on a pole. y counts from the eyes down, the feet are at -1 */
const DOLL = `
float body(float y,float foot){                                            // half its width at this height. foot: how far the round base reaches down in the picture
  float s=(-.2-y)/.8, b=(-1.-y)/max(foot,.001);
  return y>-.2?-1.:y>-1.?.4*sqrt(s*(2.-s)):max(.07,.4*sqrt(max(0.,1.-b*b)));
}
float cover(float gap){ float e=max(fwidth(gap),.001); return smoothstep(e*.7,-e*.7,gap); }`

const STAND = `
uniform mat4 u_view; uniform vec3 u_eye, u_right; uniform vec2 u_lens; uniform float u_size, u_floor, u_foot; out vec2 v_p; flat out int v_head;
void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); v_head=gl_InstanceID;
  if(v_head==1){ v_p=(q*2.-1.)*${HEAD * 1.06}; gl_Position=u_view*vec4(u_eye,1.); gl_Position.xy+=v_p*u_size*u_lens; gl_Position.z-=.002; }
  else { v_p=vec2(q.x-.5,mix(-max(u_floor/u_size,1.+u_foot),-.2,q.y)); gl_Position=u_view*vec4(u_eye+(u_right*v_p.x+vec3(0.,v_p.y,0.))*u_size,1.); }
}`
const FIGURE = `${DOLL}${GLOSS}
uniform vec3 u_ink, u_right, u_to; uniform float u_foot; in vec2 v_p; flat in int v_head; out vec4 o;
void main(){
  bool head=v_head==1; float w=head?${HEAD}:max(body(v_p.y,u_foot),.01);
  vec3 n=head?vec3(v_p/w,0.):vec3(clamp(v_p.x/w,-1.,1.),.5*smoothstep(-.7,-.2,v_p.y),0.)*.98; n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
  vec3 c=u_ink*(.5+.9*shade(n));
  if(head){                                                                // two eyes, looking at the rain
    vec3 g=n.x*u_right+n.y*cross(u_to,u_right)+n.z*u_to; g.x=abs(g.x);
    c=mix(c,vec3(1.),smoothstep(.9,.92,dot(g,vec3(.449,.13,-.884))));
    c=mix(c,u_ink,smoothstep(.968,.98,dot(g,vec3(.407,.1,-.908))));
  }
  o=vec4(c+shine(n,40.)*.7,cover(head?length(v_p)-w:abs(v_p.x)-body(v_p.y,u_foot)));
}`

const GROUND = `uniform mat4 u_view; uniform vec3 u_eye; uniform float u_floor; out vec2 v_p;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); v_p=vec2(q.x*2.-1.,-q.y*2.6); gl_Position=u_view*vec4(u_eye+vec3(v_p.x,-u_floor,v_p.y),1.); }`
const SHADOW = `${DOLL}
uniform vec3 u_shade; uniform float u_floor, u_size, u_dark; in vec2 v_p; out vec4 o;
void main(){                                                               // from this spot on the ground, look towards the sun: is the person in the way?
  vec2 p=vec2(v_p.x,-u_floor-v_p.y*${Math.tan(SUN).toFixed(5)})/u_size;
  o=vec4(u_shade,max(cover(length(p)-${HEAD}),cover(abs(p.x)-body(p.y,0.)))*u_dark*smoothstep(1.3,.8,length(v_p)));
}`

/** Next to the words the picture has no visible edge, so it fades out there */
const FADE = `uniform vec3 u_back; uniform vec2 u_edge; out vec4 v_c;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); bool side=u_edge.x>0.; gl_Position=vec4((side?vec2(q.x*u_edge.x,q.y):vec2(q.x,q.y*u_edge.y))*2.-1.,0.,1.); v_c=vec4(u_back,1.-(side?q.x:q.y)); }`

export const rainbow = {
  /** Leave high empty and the pole goes up and down with the tour */
  defaults: { high: null, back: '#7ccbff', ink: '#0d1b4c', shade: '#1257c9' },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true })
    const [drops, beams, figure, ground, ripples, fade] = [[DROP, BEAD], [BEAM, PLAIN], [STAND, FIGURE], [GROUND, SHADOW], [RIPPLE, RING], [FADE, PLAIN]].map(([v, f]) => program(gl, v, f))
    rampTexture(gl, ['#ff2340', '#ff7a1a', '#ffd21a', '#22c25e', '#1790ff', '#4a3cf0', '#a92be0'])
    gl.bindVertexArray(gl.createVertexArray())
    const light = [0, -Math.sin(SUN), -Math.cos(SUN)] // the way it travels: from behind the person, down to the shadow of the head
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches // then the picture stops after 4 seconds, looking over the person's shoulder
    let [yaw, pitch, high] = [0, SUN, state.high ?? 0] // at yaw 0 the camera sits in the person's eye
    let [clock, side, up, idle] = [still ? 1.5 : 2.8, 1, false, 9]
    let grab = null
    let edge = [0, 0]

    function steer(dt) {
      if (grab) {
        yaw += (pointer.x - grab[0]) * 0.006
        pitch = Math.min(1.2, Math.max(0.03, pitch + (pointer.y - grab[1]) * 0.005))
        grab = [pointer.x, pointer.y]
        return
      }
      idle += dt
      if (idle < 2.5) return
      clock += dt
      if (clock > STAY + TRIP) [clock, side, up] = [0, -side, !up] // back in the eye: change the height, then leave on the other side
      const pull = 1 - Math.exp(-dt * 5 * ease((idle - 2.5) / 1.5))
      const goal = side * around(clock)
      yaw += Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)) * pull
      pitch += (SUN - pitch) * pull
    }

    return {
      resize() {
        const r = canvas.getBoundingClientRect()
        edge = r.left > 1 ? [0.045, 0] : r.bottom < innerHeight - 1 ? [0, 0.06] : [0, 0]
      },
      press() { grab = [pointer.x, pointer.y] },
      release() { // the tour picks up from here and takes the short way back to the eye
        grab = null
        idle = 0
        const left = Math.atan2(Math.sin(yaw), Math.cos(yaw))
        side = left > 0 ? -1 : 1
        for (clock = STAY + TRIP / 2; around(clock) < TAU - Math.abs(left) && clock < STAY + TRIP; clock += 0.02);
      },
      frame(dt) {
        steer(dt)
        const rise = ease(clock / 3.2)
        high += ((state.high ?? (up ? rise : 1 - rise)) - high) * (1 - Math.exp(-dt * 6))
        state.now = high

        // Close to the eye the bow holds together, then it lets go
        const hold = ease(off(yaw, pitch) / 0.25)
        const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw)) * hold
        const tilted = mix(SUN, pitch, hold)
        const out = ease(off(turned, tilted) / 0.9) // 0 in the person's eye, 1 well outside
        const front = (1 - Math.cos(turned)) / 2 * (1 - high)
        const aspect = view.w / view.h
        const inside = mix(1.03 * Math.min(aspect, 1.3), 0.98 * Math.min(aspect, 1), high)
        const zoom = mix(inside, mix(1.5, 1.85, front) * Math.min(1, aspect), out)
        const dist = mix(FAR, mix(1.05, 1.35, high), out)
        const m = orbit(aspect, { yaw: turned, pitch: tilted, dist: dist / Math.max(1, 1.1 / aspect), fov: 2 * Math.atan(1 / zoom), lift: 0.12 * out * (1 - high) })
        // Slide the picture instead of tilting the camera: that keeps the circle round
        const slide = mix(mix(-0.23 - inside * Math.tan(SUN), 0, high), -0.3 * front, out)
        for (let i = 0; i < 4; i++) m[i * 4 + 1] += slide * m[i * 4 + 3]

        const back = rgb(state.back)
        const look = {
          u_view: m, u_eye: light.map(v => -v * FAR), u_sun: light, u_time: view.t + 40, u_floor: EYE + high * CLIMB, u_out: out,
          u_lens: [zoom / aspect, zoom], u_px: 2 / view.h, u_bead: 0.0125 * (1 + 0.25 * out), u_back: back, u_fog: [dist * 0.8, dist + 0.9], u_edge: edge,
          u_right: [Math.cos(turned), 0, Math.sin(turned)], u_to: [-Math.sin(turned) * Math.cos(tilted), Math.sin(tilted), Math.cos(turned) * Math.cos(tilted)],
          u_size: EYE, u_foot: 0.4 * Math.tan(tilted), u_ink: rgb(state.ink), u_shade: rgb(state.shade), u_dark: 0.5 * (1 - high * (1 - out)),
        }
        const quads = (use, count, extra) => { use({ ...look, ...extra }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count) }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(...back, 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

        // First what stays behind: shadow, ripples, plain rain, light
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        quads(ground, 1)
        quads(ripples, Math.floor(DROPS / DIM))
        quads(drops, Math.floor(DROPS / DIM), { u_dim: DIM })
        if (out > 0.01) {
          quads(beams, Math.floor(DROPS / 96), { u_white: 1, u_step: 96, u_strong: 0.6 })
          quads(beams, Math.floor(DROPS / 8), { u_white: 0, u_step: 8, u_strong: 0.42 })
        }
        // Then the solid things
        gl.disable(gl.BLEND)
        gl.enable(gl.DEPTH_TEST)
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        if (out > 0.03) quads(figure, 2)
        quads(drops, DROPS, { u_dim: 0 })
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        if (edge[0] + edge[1]) quads(fade, 1)
      },
    }
  },
}

/** How bright a drop looks from this many degrees off, counted with a million rays spread evenly over it */
const glow = from => {
  let hits = 0
  for (let i = 0; i < 1e6; i++) { const a = turn(Math.sqrt((i + 0.5) / 1e6), 1.3314); if (a >= from && a < from + 1) hits++ }
  return hits / (Math.cos(from * DEG) - Math.cos((from + 1) * DEG))
}
/** The share of the circle that stays above the horizon while the sun stands this high */
const above = sun => {
  const on = Array.from({ length: 36000 }, (_, i) => Math.cos(sun) * Math.sin(RED * DEG) * Math.sin(i * DEG / 100) - Math.sin(sun) * Math.cos(RED * DEG))
  return on.filter(y => y > 0).length / on.length
}

export const facts = [
  ['red light comes back at up to 42.3°, violet at up to 40.6°', () => Math.abs(RED - 42.31) < 0.01 && Math.abs(VIOLET - 40.56) < 0.01],
  ['near 42° it is over four times as bright as at 20°, and beyond that there is nothing', () => glow(41) / glow(20) > 4 && glow(43) === 0],
  ['from the tip of the cone, near and far drops lie on the same circle', () => [...Array(500)].every(() => {
    const [r, a, c] = [0.1 + Math.random(), Math.random() * 7, RED * DEG]
    const p = [r * Math.sin(c) * Math.cos(a), r * Math.sin(c) * Math.sin(a), r * Math.cos(c)]
    return Math.abs(Math.hypot(p[0], p[1]) / p[2] - Math.tan(c)) < 1e-9
  })],
  ['with the sun 10° high, the ground leaves 44 % of the full circle', () => Math.abs(above(SUN) - 0.438) < 0.002],
]
