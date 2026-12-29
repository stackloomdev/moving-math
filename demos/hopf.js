// The Hopf fibration: a sphere in 4D is made of circles, every two linked and none touching. Here it is projected into 3D
import { glContext, orbit, program, rampTexture, rgb } from '../lib/gl.js'

const [SEG, SIDE, ROWS] = [220, 9, 6]

const VERTEX = `
const float PI=3.14159265;
uniform mat4 u_view; uniform float u_spin, u_cols, u_open, u_thick, u_slide;
out float v_hue, v_far; out vec3 v_n, v_p;
vec4 fiber(float psi,float eta,float phi){
  vec4 q=vec4(cos(eta)*cos(psi+phi),cos(eta)*sin(psi+phi),sin(eta)*cos(psi),sin(eta)*sin(psi));
  float c=cos(u_spin), s=sin(u_spin);
  q=vec4(c*q.x-s*q.w,q.y,q.z,s*q.x+c*q.w);                         // turn it in four dimensions
  float k=1./(1.03-q.w);                                            // project from the north pole into 3D; k is the magnification
  return vec4(q.x*k,q.z*k,q.y*k,k);
}
void main(){
  int i=gl_VertexID/${SIDE + 1}, j=gl_VertexID%${SIDE + 1};
  float row=float(gl_InstanceID/int(u_cols)), col=mod(float(gl_InstanceID),u_cols)/u_cols;
  float eta=mix(.2,1.22,row/${(ROWS - 1).toFixed(1)}), phi=(col*u_open+u_slide+row*.035)*2.*PI, psi=float(i)/${SEG}.*2.*PI, e=.03;
  vec4 p=fiber(psi,eta,phi), a=fiber(psi+e,eta,phi), b=fiber(psi-e,eta,phi);
  vec3 t=normalize(a.xyz-b.xyz), n=a.xyz+b.xyz-2.*p.xyz; n=normalize(n-t*dot(n,t)+1e-7);
  float w=float(j)/${SIDE}.*2.*PI;
  v_n=n*cos(w)+cross(t,n)*sin(w);
  v_p=p.xyz+v_n*u_thick*pow(p.w,.8);
  v_hue=col*u_open+row*.09+u_slide;
  gl_Position=u_view*vec4(v_p,1.); v_far=gl_Position.w;
}`

const FRAGMENT = `
uniform sampler2D u_ramp; uniform vec3 u_back, u_eye; uniform float u_dist; in float v_hue, v_far; in vec3 v_n, v_p; out vec4 o;
void main(){
  vec3 n=normalize(v_n), v=normalize(u_eye-v_p); if(dot(n,v)<0.) n=-n;
  vec3 L=normalize(u_eye*.6+vec3(-3.,5.,1.)), c=texture(u_ramp,vec2(v_hue,.5)).rgb;
  float d=.5+.5*dot(n,L), s=pow(max(dot(normalize(L+v),n),0.),50.), r=pow(1.-max(dot(n,v),0.),3.);
  c=c*(.16+.95*d*d)+s*.75+c*r*.55;
  o=vec4(mix(c,u_back,smoothstep(u_dist-1.5,u_dist+7.,v_far)*.9),1.);
}`

export const hopf = {
  defaults: { back: '#1b0d38', speed: 1, open: 0.74 },
  create({ canvas, state, view, pointer }) {
    const gl = glContext(canvas, { antialias: true })
    const use = program(gl, VERTEX, FRAGMENT)
    rampTexture(gl, ['#ff5a5f', '#ffb13d', '#fff08a', '#5fe3b0', '#3fb7ff', '#8a6bff', '#ff6fc4'], true)
    const index = new Uint16Array(SEG * SIDE * 6)
    for (let i = 0, k = 0; i < SEG; i++) for (let j = 0; j < SIDE; j++, k += 6) {
      const a = i * (SIDE + 1) + j
      index.set([a, a + SIDE + 1, a + 1, a + 1, a + SIDE + 1, a + SIDE + 2], k)
    }
    gl.bindVertexArray(gl.createVertexArray())
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)

    const cols = view.w < 500 ? 26 : 34
    let [yaw, pitch, spin] = [0.4, 0.55, 0]
    let grab = null
    return {
      press() { grab = [pointer.x, pointer.y] },
      release() { grab = null },
      frame(dt) {
        if (grab) {
          yaw += (pointer.x - grab[0]) * 0.007
          pitch = Math.min(1.5, Math.max(-1.5, pitch + (pointer.y - grab[1]) * 0.007))
          grab = [pointer.x, pointer.y]
        } else yaw += dt * 0.16
        spin += dt * 0.24 * state.speed
        const [near, aspect] = [9.4, view.w / view.h]
        const dist = near * Math.max(1, 1.1 / aspect) // the narrower the view, the further back the camera
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(...rgb(state.back), 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.DEPTH_TEST)
        use({
          u_view: orbit(aspect, { yaw, pitch, dist: near, fov: 0.75 }),
          u_dist: dist,
          u_eye: [-Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist],
          u_spin: 0.47 * Math.sin(spin), u_cols: cols, u_open: state.open, u_thick: 0.024, u_slide: view.t * 0.02, u_back: rgb(state.back),
        })
        gl.drawElementsInstanced(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0, cols * ROWS)
      },
    }
  },
}
