// Put an animation on a page:
//   import { play } from './lib/play.js'
//   import { sunflower } from './demos/sunflower.js'
//   const demo = play(sunflower, document.querySelector('#here'), { angle: 137.5 })
//   demo.set({ angle: 137.6 })
// The element decides the size, so give it a height. Pass { drag: false } to react to the mouse without grabbing it.
//
// An animation is { defaults, create({ canvas, state, view, pointer, wake }) },
// and create returns { frame(dt), resize?(), set?(patch), press?(), release?() }.

export const motion = { on: !matchMedia('(prefers-reduced-motion: reduce)').matches }

export const messages = { broken: 'This device can’t draw this one' }

const onScreen = new Set()
let last = 0
let running = false

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
  last = now
  for (const p of onScreen) {
    try { p.tick(dt) } catch (error) { // one broken animation must not stop the others
      onScreen.delete(p)
      console.error(error)
    }
  }
  running = onScreen.size > 0
  if (running) requestAnimationFrame(loop)
}

export function play(demo, host, { drag = true, ...options } = {}) {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  host.append(canvas)
  const state = { ...demo.defaults, ...options }
  /** w and h are in CSS pixels, dpr is device pixels per CSS pixel, t is seconds played */
  const view = { w: 0, h: 0, dpr: 1, t: 0 }
  /** hands: whether the scene may be dragged */
  const pointer = { x: 0, y: 0, over: false, down: false, hands: false }

  let scene = null
  let broken = false
  let sharp = 1 // resolution scale, lowered automatically when frames run slow
  let count = 0
  let slow = 0
  let dirty = true

  const self = {
    canvas, state, view, pointer,
    /** Set to true while something covers the canvas, to stop wasting work */
    asleep: false,

    set(patch) {
      Object.assign(state, patch)
      scene?.set?.(patch)
      dirty = true
    },
    call: (name, ...args) => scene?.[name]?.(...args),
    /** Turn dragging on or off. While it is on, a finger on the canvas moves the scene instead of the page */
    drag(on) {
      pointer.hands = on
      canvas.style.touchAction = on ? 'none' : ''
    },
    /** Move a running animation elsewhere on the page without restarting it */
    move(to) {
      to.append(canvas)
      fit()
    },
    tick(dt) {
      if (broken || self.asleep || !view.w) return
      if (!scene) start()
      if (!scene || (!motion.on && !dirty && !pointer.over)) return
      view.t += dt
      scene.frame(dt)
      dirty = false
      if (!demo.heavy) return
      count++
      if (dt > 0.024) slow++
      if (count === 45) {
        if (slow > 22 && sharp > 0.45) {
          sharp *= 0.8
          fit()
        }
        count = slow = 0
      }
    },
    stop() {
      onScreen.delete(self)
      seen.disconnect()
      size.disconnect()
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    },
  }

  /** With reduced motion, skip ahead once a scene is ready and rest on a finished frame */
  function wake(seconds) {
    if (motion.on || !scene) return
    for (let s = 0; s < seconds; s += 0.25) {
      view.t += 0.25
      scene.frame(0.25)
    }
  }

  function start() {
    try {
      scene = demo.create({ canvas, state, view, pointer, wake })
      scene.resize?.()
      // With reduced motion, run a few seconds unseen and stop on a good frame
      if (!motion.on) for (let i = 0; i < 240; i++) { view.t += 1 / 60; scene.frame(1 / 60) }
    } catch (error) {
      broken = true
      console.error(error)
      canvas.replaceWith(Object.assign(document.createElement('p'), { className: 'broken', textContent: messages.broken }))
    }
  }

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    view.w = w
    view.h = h
    view.dpr = Math.min(devicePixelRatio || 1, demo.maxDpr ?? 2) * sharp
    canvas.width = Math.round(w * view.dpr)
    canvas.height = Math.round(h * view.dpr)
    scene?.resize?.()
    dirty = true
    if (scene && motion.on) scene.frame(0.0001) // resizing clears the canvas, so redraw at once to avoid a flash
  }

  const locate = e => {
    const r = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width) * view.w
    pointer.y = ((e.clientY - r.top) / r.height) * view.h
    pointer.over = true
  }
  canvas.addEventListener('pointermove', locate)
  canvas.addEventListener('pointerdown', e => {
    if (!pointer.hands) return
    canvas.setPointerCapture(e.pointerId)
    locate(e)
    pointer.down = true
    scene?.press?.()
  })
  const release = () => {
    if (!pointer.down) return
    pointer.down = false
    scene?.release?.()
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('pointerleave', () => { pointer.over = false; dirty = true })

  const size = new ResizeObserver(fit)
  size.observe(canvas)
  const seen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return onScreen.delete(self)
    onScreen.add(self)
    if (!running) {
      running = true
      last = performance.now()
      requestAnimationFrame(loop)
    }
  })
  seen.observe(canvas)
  self.drag(drag)
  return self
}
