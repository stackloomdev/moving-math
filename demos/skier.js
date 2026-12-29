// Cover for the derivative lesson: the board hugs the hill, and its tilt is the derivative
const { sin, cos } = Math
const hill = x => 0.95 * sin(x * 0.8) + 0.42 * sin(x * 1.63 + 1) + 0.16 * sin(x * 2.9)
const slope = x => 0.76 * cos(x * 0.8) + 0.6846 * cos(x * 1.63 + 1) + 0.464 * cos(x * 2.9)

const BOARD = new Path2D('M-34 -9Q-31 -3 -23 -3H23Q31 -3 34 -9')
const BODY = [
  ['#ffffff', 5, 'M2 -53Q-8 -57 -16 -51T-31 -52'],
  ['#1d1038', 8.5, 'M-12 -7L-13 -19L-3 -29M12 -7L13 -20L-1 -29'],
  ['#3a22f2', 6.5, 'M3 -46L-11 -42L-20 -49'],
  ['#3a22f2', 15, 'M-2 -30Q1 -39 5 -47'],
  ['#3a22f2', 6.5, 'M6 -46L18 -40L27 -45'],
].map(([color, width, d]) => [color, width, new Path2D(d)])

export const skier = {
  defaults: { label: 'slope' },
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    let at = 0
    let snow = []
    return {
      frame(dt) {
        const [w, h] = [view.w, view.h]
        const unit = Math.max(w, h) * 0.115
        const speed = 1.5 - slope(at) * 0.5 // faster downhill, slower uphill
        at += dt * speed * (pointer.over && !pointer.hands ? 1.7 : 1)
        const [sx, floor] = [w * 0.42, h * 0.62]
        const ground = px => floor - hill(at + (px - sx) / unit) * unit
        const m = slope(at)
        const [X, Y] = [sx, ground(sx)]

        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
        x.lineCap = x.lineJoin = 'round'
        x.fillStyle = '#ffb09c'
        x.fillRect(0, 0, w, h)
        x.fillStyle = '#ffe3d8'
        x.beginPath()
        x.arc(w * 0.74, h * 0.25, Math.min(w, h) * 0.13, 0, 7)
        x.fill()
        for (const [color, far, base, tall] of [['#ffc4b3', 0.18, 0.5, 0.2], ['#f69c8b', 0.42, 0.66, 0.16]]) { // distant hills
          x.fillStyle = color
          x.beginPath()
          x.moveTo(0, h)
          for (let px = 0; px <= w + 8; px += 8) {
            const q = (at * far * unit + px) / (h * 0.42)
            x.lineTo(px, h * base - h * tall * (Math.abs(((q * 0.7) % 2) - 1) * 0.6 + 0.4 * sin(q * 1.3)))
          }
          x.lineTo(w, h)
          x.fill()
        }

        const surface = new Path2D()
        for (let px = -10; px <= w + 10; px += 4) surface.lineTo(px, ground(px))
        const body = new Path2D(surface)
        body.lineTo(w + 10, h + 40)
        body.lineTo(-10, h + 40)
        x.fillStyle = '#d9d0fb'
        x.fill(body)
        x.translate(0, 13)
        x.fillStyle = '#fff'
        x.fill(body)
        x.translate(0, -13)
        x.strokeStyle = '#1d1038'
        x.lineWidth = 3
        x.stroke(surface)

        // snow kicked up behind the board
        if (snow.length < 90) snow.push({ x: X - 26, y: Y - 4, vx: -60 - Math.random() * 90, vy: -30 - Math.random() * 90, r: 1.5 + Math.random() * 3, age: 0 })
        x.fillStyle = '#fff'
        for (const p of snow) {
          p.age += dt
          p.vy += 190 * dt
          p.x += p.vx * dt
          p.y += p.vy * dt
          x.globalAlpha = Math.max(0, 1 - p.age / 0.8)
          x.beginPath()
          x.arc(p.x, p.y, p.r, 0, 7)
          x.fill()
        }
        x.globalAlpha = 1
        snow = snow.filter(p => p.age < 0.8)

        const tilt = -Math.atan(m)
        const [k, reach] = [Math.min(1.7, Math.max(0.85, unit / 58)), unit * 1.9]
        x.strokeStyle = '#3a22f2'
        x.lineWidth = 4
        x.beginPath()
        x.moveTo(X - cos(tilt) * reach, Y - sin(tilt) * reach)
        x.lineTo(X + cos(tilt) * reach, Y + sin(tilt) * reach)
        x.stroke()
        x.save()
        x.translate(X, Y - 2)
        x.scale(k, k)
        x.save()
        x.rotate(tilt)
        x.lineWidth = 6
        x.stroke(BOARD)
        x.restore()
        x.rotate(tilt * 0.75)
        for (const [color, width, d] of BODY) {
          x.strokeStyle = color
          x.lineWidth = width
          x.stroke(d)
        }
        x.fillStyle = '#fff'
        x.beginPath()
        x.arc(8, -60, 9.5, 0, 7)
        x.fill()
        x.fillStyle = '#1d1038'
        x.beginPath()
        x.roundRect(8.5, -64, 11, 7, 3.2)
        x.fill()
        x.restore()

        const label = `${state.label} ${m.toFixed(2).replace('-', '−')}`
        x.font = '700 15px "Noto Sans SC", sans-serif'
        const wide = x.measureText(label).width + 20
        const [lx, ly] = [Math.min(w - wide - 8, X + cos(tilt) * reach + 6), Math.min(h - 40, Math.max(8, Y + sin(tilt) * reach - 15))]
        x.fillStyle = '#3a22f2'
        x.beginPath()
        x.roundRect(lx, ly, wide, 30, 8)
        x.fill()
        x.fillStyle = '#fff'
        x.fillText(label, lx + 10, ly + 20.5)
      },
    }
  },
}
