// Why the sky is blue and the sunset red. Air scatters blue light (450 nm) about 4.35 times as strongly as red (650 nm).
// In the simplified layer of air below, only about 2% of the direct blue light is left when the sun touches the horizon, and 41% of the red
import { ramp } from '../lib/gl.js'

const PI = Math.PI, TAU = PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a, b, t) => a + (b - a) * t
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const css = ([r, g, b], a = 1) => `rgb(${r*255} ${g*255} ${b*255} / ${a})`

// A uniform spherical shell one unit thick. Solve s² + 2R sin(h) s = 2R + 1.
// The radius and vertical optical depth are illustrative, not local weather data.
const column = angle => {
  const R = 161.5, y = R * Math.sin(angle * PI / 180)
  return (2 * R + 1) / (Math.sqrt(y * y + 2 * R + 1) + y)
}
const opticalDepth = nm => 0.05 * (650 / nm) ** 4
const through = (nm, path) => Math.exp(-opticalDepth(nm) * path)
const red = 650, blue = 450
const horizon = .765
const high = 62

export const facts = [
  ['blue light of 450 nm is scattered about 4.35 times as strongly as red light of 650 nm',
    () => Math.abs(opticalDepth(blue) / opticalDepth(red) - 4.35315) < .00001],
  ['in this model, light from the horizon crosses 18 times as much air as light from straight above',
    () => Math.abs(column(90) - 1) < 1e-10 && column(0) === 18],
  ['in this model, 2% of the direct blue light and 41% of the red are left at sunset',
    () => Math.round(100 * through(blue, column(0))) === 2 && Math.round(100 * through(red, column(0))) === 41],
  ['without air, neither red nor blue is scattered', () => through(red, 0) === 1 && through(blue, 0) === 1],
]

// Fixed samples let the same rays, wave facets and silhouettes survive every change of light.
function samples() {
  let seed = 947162
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const list = (n, f) => Array.from({length:n}, (_,i) => f(i))
  const shafts = list(192, i => ({a:(i+rnd())*TAU/192, w:.002+.054*rnd()**3, shine:rnd()}))
  const count = 1700
  const rays = list(count, i => {
    const a = TAU * (i + rnd()) / count
    // Sample the unpolarized Rayleigh phase function (1 + cos² θ) in 3-D,
    // then project the scattered direction into the plane of the picture.
    let z
    do { z = 2*rnd()-1 } while (2*rnd() > 1 + z*z)
    const phi = TAU*rnd(), b = a + Math.atan2(Math.sqrt(1-z*z)*Math.cos(phi), z)
    return {dx:Math.cos(a), dy:Math.sin(a), tx:Math.cos(b), ty:Math.sin(b),
      wave:i%2 ? red : blue, hit:-Math.log(rnd()), phase:rnd(), weight:rnd()**3, speed:.16+.09*rnd(), tint:rnd()}
  })
  const waves = list(1650, i => ({x:rnd()*1.1-.05, z:((i+rnd())/1650)**1.65,
    size:.22+.78*rnd(), phase:rnd()*TAU, tone:rnd()}))
  const land = list(4, i => list(241, j => {
    const p=j/240, rough=Math.sin(p*21+i*4)*.19+Math.cos(p*32)*.1+Math.sin(53*p+2)*.04
    return (.06+.022*(i%2)) * (1-p) ** .7 * (1+rough+.029*Math.sin(p*137)+rnd()*.04)
  }))
  return {rays, shafts, waves, land}
}

// The rendered colors are a print palette. The fractions of light removed and
// transmitted set the brightness of the sky and the warmth of the sunlight.
const palettes = [
  ['#1333d9','#0b63f0','#159cff','#5bceff','#cefaff'],
  ['#15189c','#5c31be','#e3489a','#ff683a','#ffb044'],
  ['#0373cc','#164cdc','#103bb7','#08247b'],
  ['#86347b','#562e9d','#30248a','#141756'],
].map(colors => ramp(colors))
const voidColor=[.006,.012,.065]

export const sky = {
  defaults: {air:100, position:'auto'},
  create({canvas, state, view, pointer, wake}) {
    const c = canvas.getContext('2d')
    const {rays, shafts, waves, land} = samples()
    let phase=-.1, pause=0, air=state.air/100, sunX=.41, alt=1
    let grabX=0, grabY=0, targetX=sunX, targetAlt=alt, radius=.141
    const top = () => .246*Math.min(view.w,view.h)/view.h
    const yAt = h => horizon - h*(horizon-top())
    const circle = (x,y,r,fill) => {
      c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=fill; c.fill()
    }

    function drawSky(w,h,u,x,y,r,t,light,warm) {
      const g=c.createLinearGradient(0,0,0,h*horizon)
      for (let j=0;j<=12;j++) {
        const v=j/12, color=lerp(palettes[0](v),palettes[1](v),warm)
        g.addColorStop(v,css(lerp(voidColor,color,light)))
      }
      c.fillStyle=g; c.fillRect(0,0,w,h*horizon+1)
      c.save()
      c.translate(x,y)
      const halo=c.createRadialGradient(0,0,r*.86,0,0,u*.74)
      const blaze=lerp([1,1,.88],[1,.59,.06],warm)
      for(const [key,strength] of [[0,1],[.07,.86],[.19,.5],[.46,.16],[1,0]])
        halo.addColorStop(key,css(blaze,strength*light))
      c.fillStyle=halo;c.fillRect(-w,-h,2*w,2*h)
      const glint=c.createRadialGradient(0,0,r,0,0,u*.84)
      glint.addColorStop(0,'#fffde8');glint.addColorStop(.44,'#fffdcc60');glint.addColorStop(1,'#ffffdd00')
      c.fillStyle=glint
      for(const f of shafts){
        const a=f.a+.015*Math.sin(t*.45+f.a*4)
        c.globalAlpha=light*(.05+.19*f.shine)*(.63+.36*Math.cos(f.shine*30+t*1.3))
        c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*u,Math.sin(a)*u)
        c.lineTo(Math.cos(a+f.w)*u,Math.sin(a+f.w)*u);c.fill()
      }
      c.restore()
    }

    function drawSun(x,y,r,disc,light,warm){
      const glow=c.createRadialGradient(x,y,r*.96,x,y,r*1.13)
      glow.addColorStop(0,css([1,.984,.68],light));glow.addColorStop(1,'#fffede00')
      circle(x,y,r*1.13,glow)
      const ball=c.createLinearGradient(x,y-r,x,y+r)
      ball.addColorStop(0,css(lerp([1,1,1],[1,.95,.56],warm)))
      ball.addColorStop(.48,css(lerp([1,1,.986],disc,warm)))
      ball.addColorStop(1,css(lerp([1,1-.008*light,1-.13*light],[1,.1,.018],warm)))
      circle(x,y,r,ball)
    }

    // Tapered pulses: a soft luminous wake, a narrow core and a bright head.
    function streak(hue, rim, core) {
      const film=document.createElement('canvas')
      film.width=256;film.height=32
      const b=film.getContext('2d')
      b.translate(0,16)
      const fade=b.createLinearGradient(0,0,235,0)
      fade.addColorStop(0,hue+'00');fade.addColorStop(.86,hue);fade.addColorStop(1,rim)
      b.shadowColor=hue;b.shadowBlur=9
      b.fillStyle=fade;b.beginPath();b.moveTo(0,0);b.lineTo(235,-6)
      b.arc(235,0,6,-PI/2,PI/2);b.fill()
      b.shadowBlur=0
      b.fillStyle=core;b.beginPath();b.moveTo(138,0);b.lineTo(234,-1.75)
      b.arc(235,0,1.75,-PI/2,PI/2);b.fill()
      b.fillStyle='#ffffff';b.beginPath();b.arc(235,0,3,0,TAU);b.fill()
      // The tip has its own scale so a short pulse still has a round head.
      const tip=document.createElement('canvas')
      tip.width=tip.height=72
      const a=tip.getContext('2d')
      const ring=a.createRadialGradient(35,35,0,36,36,36)
      for(const [k,col] of [[0,'#ffffff'],[.2,core],[.37,rim],[.49,hue+'dc'],[.56,hue+'49'],[1,hue+'00']])
        ring.addColorStop(k,col)
      a.fillStyle=ring;a.fillRect(0,0,72,72)
      return {film,tip}
    }
    const white=streak('#fff7c5','#ffffff','#ffffe5')
    const gold=streak('#ff7a13','#ffca2a','#fffdb9')
    const azure=streak('#243aff','#1027ef','#50eaff')
    const cyan=streak('#008aff','#126bff','#63fcff')
    const vermilion=streak('#ff3845','#ff2215','#ffec95')
    const atom=document.createElement('canvas')
    atom.width=atom.height=80
    const glass=atom.getContext('2d')
    const shade=glass.createRadialGradient(27,23,1,40,40,38)
    for(const [k,col] of [[0,'#ffffff'],[.17,'#ddfaffeb'],[.48,'#c3e7ff66'],[.82,'#2450c2a3'],[.96,'#90faff'],[1,'#ffffff']]) shade.addColorStop(k,col)
    glass.beginPath();glass.arc(40,40,38,0,TAU);glass.fillStyle=shade;glass.fill()
    glass.beginPath();glass.ellipse(24,17,10,5,-.62,0,TAU);glass.fillStyle='#fff';glass.fill()

    function pulse(sprite, x,y, dx,dy, len,size, alpha, close=false){
      if(alpha<.012 || len<.5) return
      const d=view.dpr
      c.setTransform(d*dx,d*dy,-d*dy,d*dx,d*x,d*y)
      c.globalAlpha=alpha
      c.drawImage(sprite.film,-len,-size*1.5,1.09*len,size*3)
      if(close) c.drawImage(sprite.tip,-size,-size,2*size,2*size)
    }

    function drawRays(w,h,u,x,y,r,t,path,light,warm) {
      if(light < .001) return
      c.save()
      const D=.84*u
      const tauB=path*opticalDepth(blue), tauR=path*opticalDepth(red)
      for(const p of rays) {
        // Sample the first scattering in optical depth. Before the encounter
        // the packet is part of the white beam; afterwards we trace its color.
        const tau=p.wave===blue ? tauB : tauR
        const time=(p.phase+t*p.speed)%1, hit=p.hit/tau
        const d=r+D*Math.min(time,hit), s=D*Math.max(0,time-hit)
        const bx=x+d*p.dx, by=y+d*p.dy, X=bx+s*p.tx, Y=by+s*p.ty
        if (X<-.23*u || X>w+.23*u || Y<-.23*u || Y>h*horizon+.23*u) continue
        const fade=(1-smooth((time-.61)/.39))*light
        const size=(.0016+.004*p.weight)*u, len=(.022+.102*p.weight)*u
        const a=(.10+.43*p.weight)*fade*(1-.56*warm)
        const beam=warm > p.tint ? gold : white
        pulse(beam, bx,by,p.dx,p.dy,Math.min(len,d-r),size*.64,a*(1-smooth(s/(.29*u)))*.84)
        if(s<=0) continue
        const strength=a*Math.exp(-tau*s/D)
        const mark=p.wave===red?vermilion:p.weight>.3?azure:cyan
        pulse(mark, X,Y,p.tx,p.ty,Math.min(s,len*1.12),size*.9,strength)
      }
      c.restore()
    }

    // A few enlarged air molecules show a whole pulse arriving and scattering.
    // At depth s the local source of each color is proportional to σ exp(-σs).
    // The directions use equal-probability intervals of the Rayleigh phase law.
    const molecules=[
      [.165,.26,.12,1.45],[.39,.592,.42,1.12],[.71,.29,.79,1.33],
      [.865,.53,.19,.89],[.235,.50,.87,.76],[.54,.125,.66,.82],
      [.91,.157,.5,.6],[.601,.53,.33,.8]
    ]
    const directions=Array.from({length:32},(_,i)=>{
      const u=(i+.5)/32
      let a=u*TAU
      for(let j=0;j<6;j++) a-=(a+Math.sin(2*a)/6-u*TAU)/(1+Math.cos(2*a)/3)
      return a
    })
    function drawMolecules(w,h,u,x,y,r,t,path,light,warm) {
      if(light < .01) return
      c.save()
      const D=view.dpr
      molecules.forEach(([mx,my,offset,scale],i) => {
        const X=mx*w+.021*u*Math.sin(i*7+t*.39), Y=my*h+.018*u*Math.cos(i*3+t*.64)
        const dx=X-x, dy=Y-y, d=Math.hypot(dx,dy), len=d-r
        const alpha=smooth((len/u-.024)/.085)*light
        if(alpha < .02) return
        const nx=dx/d,ny=dy/d
        const at=t*(.36+.009*(i%3))+offset, f=at-Math.floor(at)
        const s=(f-.405)*u*.72, speed=scale*u
        const atMolecule=path*(.77+.22*offset)
        const b=opticalDepth(blue)*through(blue,atMolecule)
        const a=opticalDepth(red)*through(red,atMolecule)
        const ratio=b/(b+a)
        const gate=alpha*smooth(f/.12)*smooth((1-f)/.32)
        const hit=clamp(s/(u*.055))
        const amber=smooth((warm-.16)/.72)
        const inX=X+Math.min(s,0)*nx, inY=Y+Math.min(s,0)*ny
        const reach=Math.min(.39*u,len+Math.min(0,s))
        pulse(white,inX,inY,nx,ny,reach,.016*speed,gate*(1-amber),true)
        pulse(gold,inX,inY,nx,ny,reach,.016*speed,gate*amber,true)
        if(s>0){
          pulse(gold,X+s*nx,Y+s*ny,nx,ny,Math.min(.24*u,s),.012*speed,gate*(.64+.28*warm),true)
          for(let j=0;j<5;j++){
            const angle=directions[(j*7+i*11+Math.floor(at)*13)%32]
            const tx=nx*Math.cos(angle)-ny*Math.sin(angle),ty=ny*Math.cos(angle)+nx*Math.sin(angle)
            const q=s*(.69+.31*Math.sin(5.7*j+i)**2)
            const k=(((j+2*i)%5)+.5)/5
            const num=smooth((ratio-k)*12+.5)
            const size=.013*speed*(.9+.1*Math.sin(j*7))
            pulse(j%2?azure:cyan, X+q*tx,Y+q*ty,tx,ty,Math.min(q,.194*u),size,gate*num,true)
            pulse(vermilion, X+q*tx,Y+q*ty,tx,ty,Math.min(q,.194*u),size,gate*(1-num),true)
          }
        }
        // A quick squash and recovery highlights the instant of scattering.
        const kick=hit<1?Math.sin(hit*PI)*.24:0
        const l=speed*.022*(.76+.26*gate+kick)
        c.setTransform(D,0,0,D,D*X,D*Y)
        c.globalAlpha=alpha*(.52+.48*gate)
        const tilt=i*1.3+t*.43+kick*.52
        const ax=l*.56*Math.cos(tilt), ay=l*.56*Math.sin(tilt)
        c.drawImage(atom,ax-l*.87,ay-l*.87,1.74*l,1.74*l)
        c.drawImage(atom,-ax-l,-ay-l,2*l,2*l)
      })
      c.restore()
    }

    function drawSea(w,h,u,x,r,t,light,warm,disc) {
      const base=horizon*h
      const shore=lerp([.065,.34,.81],[.35,.06,.42],warm)
      land.forEach((line,i)=>{
        const flip=i%2, far=i<2, span=w*[.39,.33,.23,.16][i]
        c.beginPath(); c.moveTo(flip*w,base+1)
        line.forEach((height,j)=>c.lineTo(flip*w+(1-2*flip)*j/240*span,base-height*u*(far?.74:1.04)))
        c.lineTo(flip?w-span:span,base+1)
        c.fillStyle=css(lerp(voidColor,shore,light),far ? .47 : .86);c.fill()
      })
      const g=c.createLinearGradient(0,base,0,h)
      for(let j=0;j<=6;j++){
        const v=j/6
        g.addColorStop(v,css(lerp(voidColor,lerp(palettes[2](v),palettes[3](v),warm),.14+.86*light)))
      }
      c.fillStyle=g;c.fillRect(0,base,w,h-base)
      const ripples=Array.from({length:4},(_,i)=>
        css(lerp(voidColor,lerp(palettes[0](i/4),palettes[1](i/4),warm),light)))
      const flame=css(lerp([1,1,.96],[1,.66,.12],warm))
      const ribbon=c.createLinearGradient(x-r*1.4,0,x+r*1.4,0)
      for (const [v,a] of [[0,0],[.34,.14],[.5,.46],[.66,.14],[1,0]]) ribbon.addColorStop(v,css(disc,a))
      c.fillStyle=ribbon;c.fillRect(x-r*1.4,base,r*2.8,h-base)
      for(const f of waves){
        const z=f.z, k=f.phase+t*(1.6+.7*f.size)
        const X=f.x*w+u*(.005+.018*z)*Math.cos(k*.53)
        const Y=base+(h-base)*(z+.006*Math.sin(k)*(z+.14))
        const dx=(X-x)/r
        const spread=.2+.37*z+.41*warm
        const shine=Math.exp(-dx*dx/(spread*spread))*(1.55+.2*warm)
        const l=u*(.018+.11*z)*f.size, bh=u*(.0015+.012*z)*f.size
        const a=.5+.28*Math.sin(k)+.22*Math.sin(2*k+f.phase)
        const score=shine+.56*a+.2*f.tone
        c.fillStyle=score>1.56?'#fffbd4':score>1.08?flame:ripples[Math.floor(clamp(score)*3.99)]
        c.globalAlpha=.45+.55*a
        c.beginPath();c.moveTo(X-l*.55,Y); c.lineTo(X-l*.17,Y-bh*.6)
        c.lineTo(X+l*.52,Y-bh*.17);c.lineTo(X+.2*l,Y+bh*.53);c.lineTo(X-.27*l,Y+bh*.22);c.fill()
        if(score>1.67 && a>.79) {
          const rad=u*(a-.79)*.059*(.38+z)
          c.fillStyle='#fff'
          c.beginPath(); c.moveTo(X,Y-rad*1.65)
          c.quadraticCurveTo(X,Y,X+rad*2,Y)
          c.quadraticCurveTo(X,Y,X,Y+rad*1.65)
          c.quadraticCurveTo(X,Y,X-rad*2,Y)
          c.quadraticCurveTo(X,Y,X,Y-rad*1.65);c.fill()
        }
      }
      c.globalAlpha=1
    }

    const aim = () => {
      targetX = Math.max(.16,Math.min(.84,pointer.x/view.w-grabX))
      targetAlt = clamp((horizon-pointer.y/view.h+grabY)/(horizon-top()))
    }
    const resumeAt = value => {
      phase=Math.acos(2*clamp(value)-1)
      if(value<.22) phase=TAU-phase
    }
    return {
      press(){
        const dx=pointer.x/view.w-sunX, dy=pointer.y/view.h-yAt(alt)
        const near=Math.hypot(dx*view.w,dy*view.h)<(radius+.018)*Math.min(view.w,view.h)
        grabX=near?dx:0;grabY=near?dy:0
        state.position='auto'
        aim()
      },
      release(){
        aim()
        pause=3.8
        resumeAt(targetAlt)
        wake(.35)
      },
      set(patch){
        if(patch.position) {
          pause=0
          if(patch.position==='auto') resumeAt(alt)
        }
      },
      frame(dt){
        const {w,h,dpr,t}=view, u=Math.min(w,h)
        const held=pointer.down || (pointer.over&&!pointer.hands)
        if(held || pause>0){
          if(held) aim()
          else pause-=dt
          sunX=mix(sunX,targetX,1-Math.exp(-32*dt))
          alt=mix(alt,targetAlt,1-Math.exp(-32*dt))
        } else {
          if(state.position==='auto') phase+=dt*PI/7.15
          const goal = state.position==='auto' ? .5+.5*Math.cos(phase) : state.position==='high' ? 1 : 0
          alt=mix(alt,goal,1-Math.exp(-dt*5.8))
          sunX=mix(sunX,.41+.24*(1-alt),1-Math.exp(-dt*3))
        }
        air=mix(air,state.air/100,1-Math.exp(-dt*9))
        const path=column(alt*high)*air, R=through(red,path), B=through(blue,path)
        const warm=smooth((1-B/R-.24)/.71)
        const light=clamp((1-through(blue,air))/(1-through(blue,1)))**.52
        const disc=[1,through(530,path)/R,B/R]
        radius=.141+.091*warm
        const x=w*sunX, y=h*yAt(alt), r=u*radius
        c.setTransform(dpr,0,0,dpr,0,0)
        drawSky(w,h,u,x,y,r,t,light,warm)
        drawRays(w,h,u,x,y,r,t,path,light,warm)
        drawMolecules(w,h,u,x,y,r,t,path,light,warm)
        drawSun(x,y,r,disc,light,warm)
        drawSea(w,h,u,x,r,t,light,warm,disc)
      },
    }
  },
}
