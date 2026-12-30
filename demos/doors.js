// The Monty Hall problem. Each row is one place where the car can be, all equally likely.
// If your first pick hides a goat, there is only one door the host can open, and switching wins
const three = [1, 2, 3]
function deal(first, car, tie) {
  const available = three.filter(d => d !== first && d !== car)
  const host = available[tie % available.length]
  const swap = three.find(d => d !== first && d !== host)
  return { first, car, host, swap }
}
// When the host has a choice, both of them count. The four branches this makes are not equally likely
const worlds = (first, tie) => three.map(car => deal(first, car, tie))
const eachStart = test => three.every(first => [0,1].every(tie => test(worlds(first,tie))))
const wins = rows => ['first','swap'].map(key => rows.filter(r => r[key]===r.car).length)
export const facts = [
  ['the host only opens a door with a goat that nobody picked', () => eachStart(rows => rows.every(r =>
    r.host !== r.first && r.host !== r.car && new Set([r.first, r.swap, r.host]).size === 3))],
  ['staying wins 1 time in 3', () => eachStart(rows => wins(rows)[0] / rows.length === 1 / 3)],
  ['switching wins 2 times in 3', () => eachStart(rows => wins(rows)[1] / rows.length === 2 / 3)],
  ['whichever door you pick first, switching wins exactly when that pick was wrong', () => eachStart(rows =>
    rows.every(r => (r.first !== r.car) === (r.swap === r.car)))],
]

const PI = Math.PI, TAU = 2 * PI
const mix = (a, b, t) => a + (b - a) * t
const clamp = x => Math.max(0, Math.min(1, x))
const ease = x => (1 - Math.cos(PI * clamp(x))) / 2
const pop = x => {
  const t = clamp(x)
  if (t < .52) return 1.095 * ease(t/.52)
  if (t < .8) return 1.095 - .128 * ease((t-.52)/.28)
  return .967 + .033 * ease((t-.8)/.2)
}

// The frames, doors, animals and cars are each painted once on a small canvas and then stamped, so hundreds of bulbs can blink on their own
function workshop(rows) {
  let g
  function stamp(size, draw, scale = 2.25) {
    const surface = document.createElement('canvas')
    surface.width = surface.height = Math.ceil(size * scale)
    const prev = g
    g = surface.getContext('2d')
    g.translate(surface.width / 2, surface.height / 2)
    g.scale(surface.width / size, surface.height / size)
    draw()
    g = prev
    return { surface, size }
  }
  function paint(obj, x = 0, y = 0, s = 1, sy = s) {
    const w = obj.size * s, h = obj.size * sy
    g.drawImage(obj.surface, x - w / 2, y - h / 2, w, h)
  }
  function shades(r, colors) {
    colors.forEach((col, i) => r.addColorStop(i / (colors.length - 1), col))
    return r
  }
  const down = (y1, y2, ...cols) => shades(g.createLinearGradient(0,y1,0,y2), cols)
  const across = (x1, x2, ...cols) => shades(g.createLinearGradient(x1,0,x2,0), cols)
  const radial = (x, y, r, ...cols) => shades(g.createRadialGradient(x,y,0,x,y,r), cols)
  function fill(ink, line, w = 1, p) {
    if (ink) { g.fillStyle = ink; p ? g.fill(p) : g.fill() }
    if (line) {
      g.strokeStyle = line; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'
      p ? g.stroke(p) : g.stroke()
    }
  }
  function oval(x,y,rx,ry,ink,line,w) {
    g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU); fill(ink,line,w)
  }
  function box(x,y,b,h,r,ink,line,w) {
    g.beginPath(); g.roundRect(x,y,b,h,r); fill(ink,line,w)
  }
  function path(d, ink, line, w) { fill(ink, line, w, new Path2D(d)) }
  function both(f) {
    for (const sign of [-1,1]) { g.save(); g.scale(sign,1); f(sign); g.restore() }
  }
  const bright = '#fffad9', shadow = '#1c074f'
  const brass = (a,b) => down(a,b,'#fff9b2','#ffc348','#ad430d','#ffb212','#fff094')
  const gold = (x,y,r) => radial(x,y,r,'#fffce2','#ffe54b','#ff9b00','#a32b04')
  const palettes = [
    ['#ffb890','#ff4c4b','#f7073f','#af003b','#6e003a'],
    ['#b1ffff','#0de4f2','#008ded','#0053b6','#082876'],
    ['#ae97ea','#8761cf','#5e3baf','#422275','#2c125b'],
  ]
  const digits = [
    'M-34 -42 Q-8 -44 1 -57 H17 V34 Q17 43 32 43 V54 H-33 V43 Q-15 43 -15 34 V-26 H-34Z',
    'M-41 -23 C-42 -67 38 -69 40 -25 C42 6 4 13 -19 28 L14 28 Q29 28 31 13 H42 L37 54 H-41 V37 C-28 13 10 -2 10 -29 C10 -49 -15 -52 -22 -37 C-4 -36 -5 -10 -24 -10 Q-40 -10 -41 -23Z',
    'M-39 -29 C-38 -65 39 -70 39 -29 Q39 -8 14 -3 C56 3 53 57 0 57 Q-38 56 -41 30 C-44 7 -12 4 -12 24 Q-12 36 -25 38 C-16 53 12 51 12 24 Q12 2 -12 4 V-8 Q10 -7 9 -30 C8 -51 -17 -50 -23 -37 C-8 -36 -8 -14 -26 -14 Q-39 -14 -39 -29Z',
  ]
  function numeral(n,x,y,scale,dark) {
    g.save(); g.translate(x,y); g.scale(scale,scale)
    g.translate(0,7); path(digits[n-1], dark,dark,4)
    g.translate(0,-3); path(digits[n-1], '#ff9e2f','#bd430d',2)
    g.translate(0,-5); path(digits[n-1], down(-56,54,'#ffffff','#fffcdc','#ffe28b'),bright,2)
    g.restore()
  }
  const frame = palettes.map(([light,top,mid,low,dark]) => stamp(312, () => {
    const arch=(r,b,dy,ink,line,w)=>box(-r,-r+dy,2*r,r+b,[r,r,9,9],ink,line,w)
    arch(132,122,9,shadow)
    arch(131,122,5,across(-131,131,low,dark,low,dark))
    arch(131,119,0,down(-130,113,light,top,mid,low))
    arch(126,117,0,down(-126,105,low,mid,low,dark),light,1.7)
    arch(109,110,0,brass(-117,93),dark,2)
    arch(105,108,1,down(-107,104,dark,shadow,low))
    arch(102,103,2,radial(0,91,177,low,'#240647','#10052f'))
    box(-134,103,268,23,8,down(103,126,light,top,mid,low,dark))
    box(-127,106,254,4,2,'#ffffff90')
  }))
  const leaves = palettes.slice(0,2).map(([light,top,mid,low,dark]) => three.map(n => stamp(228, () => {
    box(-101,-99,202,202,[101,101,3,3],down(-100,103,top,mid,mid,low),dark,2)
    box(-93,-91,186,186,[93,93,9,9],down(-90,96,mid,low,dark),light,1.5)
    box(-89,-87,178,178,[89,89,7,7],radial(-22,-60,175,top,mid,low),dark,2)
    path('M-85 8 Q-80 -84 3 -84 Q63 -82 84 -23 Q-28 -43 -85 48Z',down(-84,16,'#ffffff38','#ffffff00'))
    numeral(n,-5,5,.98,dark)
    oval(72,30,15,17,'#26043d66')
    oval(72,26,14,15,brass(9,40),dark,1.5)
    oval(71,24,10,10,gold(66,19,17))
    oval(68,20,3,2,bright)
    for (const y of [-18,68]) box(-102,y,10,25,3,brass(y,y+25),dark,1.5)
  })))
  const bulbs = ['#ffbe4d','#fffc9d','#ab8ca3'].map((core,i) => stamp(34, () => {
    const dim = i === 2
    if(!dim) oval(0,0,17,17,radial(0,0,17,'#ffbc19bf','#ff9b0025','#ff9b0000'))
    oval(0,1,6.2,6.6,'#23003282')
    oval(0,0,5.5,5.5,radial(-1.5,-2,8,dim?'#dcc9ed':'#fff',core,dim?'#5c4184':'#ff7800'))
    if (i === 1) oval(-.4,-.8,4,4,'#fffef3')
  }, 2))
  const lamps = []
  for (let i=0;i<=22;i++) lamps.push([-117*Math.cos(i*PI/22),-117*Math.sin(i*PI/22)])
  for (let i=1;i<=6;i++) { lamps.unshift([-117,i*16]); lamps.push([117,i*16]) }

  // The goat holds on to the sill with its front hooves and looks out between them
  const chest = stamp(220, () => {
    path('M-69 104 Q-69 52 0 47 Q69 52 69 104Z',down(51,103,'#91421b','#e9a55e','#fff1c4'))
    path('M-43 65 Q0 103 43 65',null,'#b32035',9)
    oval(0,91,10,11,gold(-3,85,16))
    both(() => {
      oval(56,98,24,7,'#43143c42')
      oval(56,87,19,15,down(72,102,'#ffffdf','#ffd595','#a25327'))
      for(const d of [-1,1]) oval(56+d*7,97,8,11,radial(53+d*7,90,19,'#a45a4c','#602139','#1c0d32'))
    })
  })
  const goat = [false,true].map(blink => stamp(240, () => {
    const milk = radial(-16,-25,105,'#fffef3','#fff2ca','#eab27d','#ad6240')
    both(() => {
      path('M23 -35 Q30 -70 61 -91 Q68 -95 64 -85 Q53 -60 59 -35 L42 -11Z',
        across(35,69,'#783117','#eda74c','#ffe594','#9f4912'),'#752913',2)
      path('M46 -75 Q50 -70 58 -70 M37 -63 Q46 -57 57 -58 M31 -51 Q42 -45 57 -46',null,'#89390d8a',2.8)
      path('M34 -7 Q58 -42 103 -27 Q90 20 34 1',milk,'#bc754c',2)
      path('M44 -7 Q64 -35 94 -22 Q81 8 44 -7',down(-25,4,'#a83737','#ff927e','#ffc492'))
    })
    path('M-24 50 Q-22 80 -7 92 L-7 84 L5 98 Q27 80 21 48Z',down(50,95,'#b76331','#ffcd82','#fff9cb'))
    path('M0 -50 C65 -51 70 9 44 53 Q30 74 0 70 Q-33 74 -46 53 C-70 9 -67 -51 0 -50',milk,'#d38953',2)
    both(() => {
      oval(36,24,18,13,radial(36,24,17,'#ff7c65c0','#ff946010'))
      if(blink) path('M16 8 Q26 16 37 6',null,'#421430',4.5)
      else {
        oval(26,5,12,16,down(-10,20,'#ad582d','#592030','#230d24'))
        oval(25,6,10,13,'#240f29')
        oval(21,1,4.5,5,'#fff')
        oval(29,12,2,2,'#ffc289')
      }
      path('M17 -14 Q26 -22 36 -18',null,'#8d4c31',4.5)
    })
    oval(0,46,34,25,'#c77649')
    oval(0,44,34,24,radial(-10,30,52,'#fff9d9','#ffd692','#e28861'))
    path('M-12 34 C-16 27 16 27 12 34 Q0 52 -12 34Z',down(28,43,'#ae5959','#4c172c'))
    path('M0 41 V47 Q-7 56 -15 48 M0 47 Q7 56 15 48',null,'#5e182b',3)
    path('M-41 -38 Q-45 -59 -24 -58 Q-14 -83 9 -64 Q27 -70 31 -54 Q45 -53 41 -38 Q36 -22 15 -30 Q0 -16 -14 -29 Q-34 -20 -41 -38',
      down(-68,-25,'#fff','#fff9dd','#edbf85'))
    path('M-23 -53 Q-6 -74 3 -53 M12 -51 Q24 -61 27 -46',null,'#ffffff99',5)
  }))
  // Two round headlights, a chrome bumper and a star for a badge
  function star(r, ink, line) {
    g.beginPath()
    for(let i=0;i<10;i++){
      const a = i*PI/5, d = r*(i%2 ? .48 : 1)
      g.lineTo(Math.sin(a)*d,-Math.cos(a)*d)
    }
    g.closePath(); fill(ink,line,1.3)
  }
  const car = stamp(246, () => {
    const chrome=(a,b)=>down(a,b,'#fff','#eafaff','#88a6d5','#413a64','#b1bbe4','#fff')
    const shell=down(-68,77,'#ffefa4','#ffb100','#ff9600','#ffe036','#ffb200','#f26000','#98200b')
    oval(0,93,99,10,radial(0,94,93,'#26042ddd','#34032a88','#23003500'))
    both(() => {
      box(50,42,34,52,11,across(50,84,'#0a081c','#342449','#181027','#09051a'))
      for(let i=0;i<3;i++) box(57+i*9,79,3,14,1,'#08041c')
      path('M66 7 L83 -3',null,'#280d30',6)
      oval(86,-6,12,9,chrome(-15,4),'#4d2650',2)
    })
    path('M-82 23 Q-72 -26 -56 -50 Q-49 -66 0 -67 Q50 -66 57 -50 Q75 -19 82 23Z',shell,'#ad440a',2)
    path('M-68 5 Q-59 -43 -44 -49 Q0 -58 44 -49 Q59 -43 68 5Z',down(-53,5,'#140f36','#292658','#68699e'),'#6d3014',5)
    path('M-68 4 Q-59 -43 -44 -49 Q0 -58 44 -49 Q59 -43 68 4',null,'#fff3ad',2.6)
    both(() => box(8,-18,37,23,7,'#191633'))
    path('M-62 0 L-18 -51 L4 -51 L-39 0 M-30 0 L11 -51 H16 L-24 0 M18 1 L53 -37 L58 -29 L33 1', '#98eaff64')
    path('M-87 58 Q-87 16 -65 5 Q0 -16 65 5 Q87 16 87 58 Q87 81 63 81 H-63 Q-87 81 -87 58',
      down(-2,81,'#fff394','#ffcf00','#ff8e00','#bb3900','#711521'))
    both(() => {
      oval(61,41,32,38,radial(55,13,63,'#fff6b3','#ffca08','#ff9b00','#ad2606'))
      oval(62,34,20,20,'#a33505')
      oval(62,32,19,19,chrome(13,51))
      oval(62,32,15,15,radial(61,29,18,'#fff','#ffffeb','#ffe990','#ff9900'),'#754435',2)
      oval(56,26,5,5,'#fff')
      path('M10 2 Q47 3 32 33',null,'#ffef8999',3)
    })
    box(-37,36,74,35,13,chrome(36,71))
    box(-33,40,66,27,11,'#200e2e')
    for(let y=46;y<66;y+=6) box(-29,y,58,2,1,'#9692a7')
    box(-94,63,188,14,7,chrome(63,77),'#2e163e',2)
    box(-23,59,46,21,4,'#341431','#fff9d9',2)
    g.translate(0,69); star(8,'#ffcf09')
    oval(0,-48,9,8,down(-56,-40,'#fff','#abc3ff','#2d1931'))
    oval(0,-48,6,5,'#dd3421')
  })
  const gleam = stamp(96, () => {
    oval(0,0,47,47,radial(0,0,47,'#fffff9','#fffe9799','#ffdf9510','#ffdf9500'))
    path('M-36 0 Q0 -2 0 -31 Q2 0 36 0 Q0 2 0 31 Q-2 0 -36 0Z','#fffce2')
  },1.5)
  const sunrise = stamp(226, () => {
    box(-102,-99,204,202,[102,102,4,4],radial(0,0,135,'#fff790','#ffa213','#bf3522','#731341'))
    g.clip()
    for(let i=0;i<18;i++) {
      g.rotate(TAU/18)
      path('M0 0 L-21 -164 H13Z','#fff9a449')
    }
  })
  const coin = stamp(64, () => {
    oval(0,3,27,27,brass(-27,30),'#9c280c',1.8)
    oval(0,0,27,27,down(-27,27,'#fffaa3','#ffdd29','#ff9800'),'#ffd026',1.8)
    oval(0,0,21,21,down(-23,22,'#eb7200','#ffc90c','#ffef6c'),'#dc6811',1.8)
    star(18,'#fff58a','#d97403')
    path('M-22 -8 Q-15 -25 6 -23',null,'#ffffc6',3)
  },1.5)
  const medallions = palettes.slice(0,2).map(([light,top,mid,low,dark], i) => stamp(280, () => {
    oval(0,6,129,129,shadow)
    oval(0,1,128,128,brass(-129,129),dark,2)
    oval(0,0,120,120,down(-115,124,light,top,mid,low,dark),dark,2)
    oval(0,0,104,104,radial(-18,-56,171,top,mid,low,dark),light,3)
    numeral(wins(rows)[i],-43,-35,.78,dark)
    numeral(rows.length,43,34,.78,dark)
    path('M-58 63 L58 -55',null,dark,10)
    path('M-58 59 L58 -59',null,bright,9)
    for(let j=0;j<40;j++){
      const a=j*TAU/40
      paint(bulbs[j%2],112*Math.cos(a),112*Math.sin(a),.7)
    }
  }))
  const plaques=three.map(n=>stamp(56,()=>{
    box(-25,-18,50,36,15,brass(-21,19),shadow,1.7)
    box(-22,-15,44,30,12,down(-15,15,'#180740','#46145e'))
    numeral(n,0,-.5,.222,shadow)
  }, 3))
  function door({x,y,n,row,hue,isHost,won,open,push,scale,grey,focus}, t) {
    g.save()
    g.translate(x,y); g.scale(scale,scale)
    paint(frame[hue])
    if(grey) { g.globalAlpha = grey; paint(frame[2]); g.globalAlpha = 1 }
    if(open>0) {
      g.save()
      if (won) paint(sunrise)
      if (open < .996) {
        g.beginPath(); g.roundRect(-102,-99,204,202,[102,102,4,4]); g.clip()
      }
      const beat = t*3 + row*1.8 + n
      const k = (.54 + push*.46) * (1 + focus*.06)
      if (won) {
        g.translate(0,97); g.scale(k,k)
        g.rotate(.017*Math.sin(beat*1.45))
        paint(car,0,-94+Math.cos(beat*2))
        const shine = .59+.35*Math.cos(beat*2.1)
        for(const side of [-1,1]) paint(gleam,side*62,-62,shine)
      } else {
        paint(chest,0,101*(1-k),k)
        g.translate(0,56*(1-push)+Math.cos(beat)*2.6)
        g.rotate(.088*Math.sin(beat*.73))
        paint(goat[+(Math.sin(beat*.7)>.994)],0,-6,.932*k)
      }
      g.restore()
    }
    if(open<1) {
      g.save()
      const a = PI*.5*open
      g.translate(-102,0)
      g.transform(Math.cos(a),.077*Math.sin(a),0,1,0,0)
      paint(leaves[hue][n-1],102,0)
      g.restore()
    }
    lamps.forEach(([lx,ly],j) => {
      const bright = (j+Math.floor(t*9)+row)%5
      const bulb = isHost && grey>.52 ? 2 : won && push>.5 ? +(bright>0) : +(bright<2)
      paint(bulbs[bulb],lx,ly,bulb===2?.79:1.09+.15*focus+.21*won*push)
    })
    if (open>.4) paint(plaques[n-1],0,114,pop((open-.4)/.6))
    g.restore()
  }
  return { door, paint, coin, medallions, target(ctx){g=ctx} }
}

const cycle = 11.84
function sizes(w,h) {
  const u = Math.min(w/869,h/868), edge = w/(2*u)
  const dx = Math.min(365,(edge-140)*.96), dy = Math.min(332,(h/u/2-144)*.98)
  const half = Math.min(166, Math.max(141, edge*.307))
  const medal = Math.min(268,(edge-half-136)*.935)
  return { u, edge, dx, dy, half, medal }
}

export const doors = {
  defaults: { first:1, at:0, tie:0 },
  create({canvas, view, pointer, state}) {
    let rows=worlds(state.first,state.tie)
    const ctx=canvas.getContext('2d'), art=workshop(rows)
    art.target(ctx)
    let press, pause = 0, visible = [], hover = Array(9).fill(0)
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce && !state.at) state.at=8.5
    function restart(first) {
      state.first=first
      state.tie=1-state.tie
      rows=worlds(first,state.tie)
      state.at=reduce ? 8.5 : 0
      pause=0
    }
    function hit() {
      const {w,h}=view, {u}=sizes(w,h)
      const x=(pointer.x-w/2)/u, y=(pointer.y-h/2)/u
      return visible.findLast(p=>Math.abs(x-p.x)<135*p.scale && Math.abs(y-p.y)<134*p.scale)
    }
    function drag() {
      const change = (pointer.x-press.x)/view.w
      if (Math.abs(change)*view.w>4) press.moved=true
      if(press.moved) state.at = Math.min(10,Math.max(0,press.at+change*13))
    }
    return {
      press() { press={ x:pointer.x, at:state.at, n:hit()?.n } },
      release() {
        if (!press) return
        drag()
        if (!press.moved && press.n) restart(press.n)
        else if (press.moved) pause=1.3
        press=null
      },
      set(patch) { if (patch.first) restart(patch.first) },
      frame(dt) {
        const {w,h,dpr}=view, {u,edge,dx,dy,half,medal}=sizes(w,h)
        if (press) drag()
        else if (pause>0) pause-=dt
        else if (!reduce) state.at+=dt
        if (state.at>=cycle) {
          state.at-=cycle
          state.tie=1-state.tie
          rows=worlds(state.first,state.tie)
        }
        const time=state.at, first=state.first
        const t=reduce ? 0 : view.t
        const reset=ease((time-10.57)/1.17)
        const group=ease((time-6.28)/1.06)*(1-reset)
        const sign = first===3 ? -1 : 1
        const active=pointer.over ? hit() : null
        visible=[]
        ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h)
        ctx.translate(w/2,h/2); ctx.scale(u,u)
        for (const {host,swap,car:i} of rows) {
          for(const n of three) {
            const isHost=host===n, won=n===i, hue=+(n!==first)
            const age=time-(isHost?1.18:n===swap?4.68:3.08)-i*.074
            const open=ease(age/.59)*(1-ease((time-10.36)/.61))
            const push=pop((age-.2)/.85)*(1-ease((time-10.36)/.59))
            const grey=isHost ? ease((time-2.37)/.74)*(1-ease((time-10.34)/.48)) : 0
            const fade=isHost ? ease((time-5.92)/.61)*(1-ease((time-11.08)/.66)) : 0
            const k=(i-1)*3+n-1
            const focus=hover[k]=mix(hover[k],+(active?.k===k),1-Math.exp(-dt*15))
            const base=(n-2)*dx, bob=Math.sin(t*2.25+i+n)*2.1
            const x=isHost ? base : mix(base,sign*(hue?half:-half),group)
            // If the middle door was picked, the left one sometimes has to cross to the right. Both swing around each other, so car and goat stay in sight
            const cross=first===2 && swap===1 && !isHost ? Math.sin(PI*group)**.72 : 0
            const leap=5*Math.sin(PI*group)+68*cross
            const y=(i-2)*dy+bob+fade*33-3*focus+leap*(hue?-1:1)
            const scale=(1-fade)*(1-.11*grey+focus*.033+.038*Math.sin(PI*open)+.035*won*push)*(1-.56*cross)
            if(scale>.005) visible.push({k,x,y,scale,focus,n,row:i,hue,won,isHost,open,push,grey})
          }
        }
        // Every car that is won brings the same shower of coins, so the side that switches gets two
        if(time>6.8 && time<10.98) {
          for(const p of visible) if(p.won) {
            const dir=sign*(p.hue?1:-1)
            for(let j=0;j<278;j++){
              const q=(time-6.8-(j*1.61803399%1)*2.34)/1.79
              if(q<0 || q>1) continue
              const x=p.x+dir*(edge-half)*q*(.4+1.14*(j*2.389%1))
              const y=p.y+q*(q*1630-608-510*(j*1.731%1))
              const r=.27+.45*(j*.317%1)
              art.paint(art.coin,x,y,r*(.12+.88*Math.abs(Math.cos(q*13+j))),r)
            }
          }
        }
        visible.sort((a,b)=>+b.isHost-+a.isHost || b.hue-a.hue)
        for(const p of visible) art.door(p,t)
        const arrival=pop((time-6.96)/.91)*(1-ease((time-10.12)/.53))
        if(arrival>0) for (const hue of [0,1]) {
          const x=sign*(hue?1:-1)*(edge+half+130)/2
          art.paint(art.medallions[hue],x,5*Math.sin(t*2+hue),arrival*medal/280)
        }
      },
    }
  },
}
