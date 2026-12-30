// Put an animation on a page:
//   import { play } from './lib/play.js'
//   import { sunflower } from './demos/sunflower.js'
//   const demo = play(sunflower, document.querySelector('#here'), { angle: 137.5 })
//   demo.set({ angle: 137.6 })
// The element decides the size, so give it a height. Pass { drag: false } to react to the mouse without grabbing it.
//
// An animation is { defaults, create({ canvas, state, view, pointer, wake }) },
// and create returns { frame(dt), resize?(), set?(patch), press?(), release?() }.
// It may be created again later, see rest(), so whatever should survive that belongs in state.

export const motion = { on: !matchMedia('(prefers-reduced-motion: reduce)').matches }

export const messages = { broken: 'This device can’t draw this one' }

const onScreen = new Set()
let last = 0
let gap = 0 // how long the last frame really took, in seconds
let running = false

function loop(now) {
  gap = (now - last) / 1000
  const dt = Math.min(0.05, Math.max(0.001, gap))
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
  let canvas = document.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  host.append(canvas)
  const state = { ...demo.defaults, ...options }
  /** w and h are in CSS pixels, dpr is device pixels per CSS pixel, t is seconds played */
  const view = { w: 0, h: 0, dpr: 1, t: 0 }
  /** hands: whether the scene may be dragged */
  const pointer = { x: 0, y: 0, over: false, down: false, hands: false }

  let scene = null
  let worked = false
  let broken = false
  let lost = false // the browser switched this canvas off
  let losses = 0 // how often that happened in plain sight lately
  let wait = 0 // seconds until it may start over
  let sharp = 1 // resolution scale, lowered automatically when frames run slow
  let gaps = []
  let pace = 0 // the usual time per frame before the resolution was last lowered
  let settled = false
  let dirty = true

  const self = {
    canvas, state, view, pointer,
    /** Set to true while something covers the canvas, to stop wasting work */
    asleep: false,

    set(patch) {
      Object.assign(state, patch)
      scene?.set?.(patch)
      dirty = true
      wake(1)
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
      if (lost && (wait -= dt) > 0) return
      if (lost) renew()
      if (!scene) start()
      if (!scene || (!motion.on && !dirty && !pointer.over)) return
      view.t += dt
      scene.frame(dt)
      dirty = false
      losses = Math.max(0, losses - dt / 30) // half a minute without trouble makes up for one
      if (!demo.heavy || settled || gaps.push(gap) < 45) return
      const usual = gaps.sort((a, b) => a - b)[22]
      gaps = []
      if (usual < 0.024 || sharp < 0.45) return
      // If fewer pixels did not help last time, they are not what is slow: phones saving power stop at 30 frames a second
      settled = pace > 0 && usual > pace * 0.93
      sharp *= settled ? 1.25 : 0.8
      pace = usual
      fit()
    },
    stop() {
      onScreen.delete(self)
      seen.disconnect()
      size.disconnect()
      if (scene) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    },
  }

  /** With reduced motion, skip ahead unseen and rest on a finished frame */
  function wake(seconds) {
    if (motion.on || !scene) return
    for (let s = 0; s < seconds; s += 0.05) {
      view.t += 0.05
      scene.frame(0.05)
    }
  }

  function start() {
    try {
      scene = demo.create({ canvas, state, view, pointer, wake })
      scene.resize?.()
      // With reduced motion, run a few seconds unseen and stop on a good frame
      if (!motion.on) for (let i = 0; i < 240; i++) { view.t += 1 / 60; scene.frame(1 / 60) }
      worked = true
    } catch (error) {
      if (worked) return rest() // this device can do it, the browser just has no WebGL to spare right now
      broken = true
      console.error(error)
      canvas.replaceWith(Object.assign(document.createElement('p'), { className: 'broken', textContent: messages.broken }))
    }
  }

  /**
   * Browsers keep only so many WebGL canvases running on a page (Chrome on Android: 8) and switch off the one that was
   * drawn longest ago. It never draws again, so once it is back on screen, start over on a new canvas just like it.
   * If it happens in plain sight, too many are on screen at once. Then wait twice as long each time, or they would keep
   * switching each other off.
   */
  function rest() {
    scene = null
    lost = true
    wait = onScreen.has(self) ? 2 ** losses++ - 1 : (losses = 0)
  }

  function renew() {
    const old = canvas
    canvas = self.canvas = old.cloneNode()
    old.replaceWith(canvas)
    lost = pointer.down = false
    watch()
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
  const release = () => {
    if (!pointer.down) return
    pointer.down = false
    scene?.release?.()
  }

  const size = new ResizeObserver(fit)
  const seen = new IntersectionObserver(changes => {
    if (!changes.pop().isIntersecting) return onScreen.delete(self)
    onScreen.add(self)
    if (!running) {
      running = true
      last = performance.now()
      requestAnimationFrame(loop)
    }
  })

  function watch() {
    canvas.addEventListener('pointermove', locate)
    canvas.addEventListener('pointerdown', e => {
      if (!pointer.hands) return
      canvas.setPointerCapture(e.pointerId)
      locate(e)
      pointer.down = true
      scene?.press?.()
    })
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    canvas.addEventListener('pointerleave', () => { pointer.over = false; dirty = true })
    canvas.addEventListener('webglcontextlost', rest)
    for (const observer of [size, seen]) {
      observer.disconnect()
      observer.observe(canvas)
    }
  }

  watch()
  self.drag(drag)
  return self
}
