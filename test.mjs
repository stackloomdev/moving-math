// node test.mjs  checks the math behind the pictures, and that the player brings back what the browser switches off
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

globalThis.Path2D = class {} // some demos prepare their brushes on import; Node has no canvas

const { accelerate } = await import('./demos/pendulum.js')
const { toCircles } = await import('./demos/fourier.js')
const { GOLDEN } = await import('./demos/sunflower.js')
const { builders } = await import('./demos/shapes.js')
const { demos } = await import('./demos/index.js')
const { opening } = await import('./seo/paths.js')

test('the double pendulum keeps its energy', () => {
  const energy = ([a, b, u, v]) => u * u + 0.5 * v * v + u * v * Math.cos(a - b) - 9.8 * (2 * Math.cos(a) + Math.cos(b))
  const rate = s => { const out = [0, 0, 0, 0]; accelerate(s, 0, out); return out }
  const plus = (s, k, h) => s.map((v, i) => v + k[i] * h)
  let s = [2.2, 2.75, 0, 0]
  const start = energy(s)
  const h = 1 / 200
  for (let i = 0; i < 14 / h; i++) {
    const a = rate(s), b = rate(plus(s, a, h / 2)), c = rate(plus(s, b, h / 2)), d = rate(plus(s, c, h))
    s = s.map((v, j) => v + ((a[j] + 2 * b[j] + 2 * c[j] + d[j]) * h) / 6)
  }
  assert.ok(Math.abs((energy(s) - start) / start) < 1e-4)
})

test('enough circles redraw the original outline', () => {
  const loop = Array.from({ length: 3600 }, (_, i) => { // a wavy ring
    const t = (i / 3600) * 2 * Math.PI
    const r = 1 + 0.2 * Math.cos(5 * t)
    return [3 + r * Math.cos(t), 2 + r * Math.sin(t)]
  })
  const { center, waves } = toCircles(loop)
  for (const part of [0, 0.13, 0.5, 0.77]) {
    const angle = part * 2 * Math.PI
    let [x, y] = center
    for (const { k, re, im } of waves) {
      x += re * Math.cos(k * angle) - im * Math.sin(k * angle)
      y += re * Math.sin(k * angle) + im * Math.cos(k * angle)
    }
    const [ex, ey] = loop[Math.round(part * 3600)]
    assert.ok(Math.hypot(x - ex, y - ey) < 0.01, `off by ${Math.hypot(x - ex, y - ey)}`)
  }
})

test('the golden angle divides a turn by the golden ratio', () => {
  const phi = (1 + Math.sqrt(5)) / 2
  assert.ok(Math.abs(GOLDEN / 360 - (1 - 1 / phi)) < 1e-12)
})

for (const name in builders) {
  test(`${name}: every point is a real point`, () => {
    const points = builders[name](5000)
    assert.ok(points.length >= 5000 * 7)
    assert.ok(points.every(Number.isFinite))
  })
}

for (const file of readdirSync(new URL('./demos/', import.meta.url)).filter(f => !f.includes('worker'))) {
  const { facts = [] } = await import(`./demos/${file}`)
  for (const [claim, holds] of facts) test(`${file.slice(0, -3)}: ${claim}`, () => assert.ok(holds()))
}

test('the first screen shows what an AI made, and changes color every time', () => {
  const cast = opening.map(id => demos.find(d => d.id === id))
  for (const [i, d] of cast.entries()) {
    assert.ok(d?.ask, opening[i])
    assert.ok(['en', 'zh'].includes(d.ask.from), d.id)
    assert.notEqual(d.bg, cast[(i + 1) % cast.length].bg, d.id)
  }
})

test('every demo speaks both languages', () => {
  const texts = d => [d.title, d.line, d.text, d.hint, d.page, d.ask, ...(d.controls ?? []).flatMap(c => [c.label, c.placeholder, ...(c.options ?? []).map(o => o[1])])]
  for (const d of demos) for (const text of texts(d)) if (text) assert.ok(text.en && text.zh, `${d.id} is missing a translation`)
})

test('the skill carries the same player and examples as the site', async () => {
  const { stale } = await import('./skills/sync.mjs')
  assert.deepEqual(stale(), [], 'run node skills/sync.mjs')
})

test('the skill packs a scene into one page that needs nothing else', async () => {
  const { pack } = await import('./skills/moving-math/scripts/pack.mjs')
  const folder = mkdtempSync(join(tmpdir(), 'moving-math-'))
  const file = join(folder, 'dot.js')
  writeFileSync(file, `import { ramp, rgb as split } from '../lib/gl.js'
export const scene = { defaults: {}, create: () => ({ frame() {} }) }
export const page = { bg: '#000000', ink: '#ffffff', title: 'A <dot>', text: 'Hi', tex: 'x^2' }
export const facts = [['a gradient starts at its first color', () => ramp(['#ff0000', '#00ff00'])(0)[0] > 0.99 && split('#ff0000')[0] === 1]]`)
  const html = readFileSync((await pack(file)).out, 'utf8')
  assert.doesNotMatch(html, /^\s*(import|export) |\{\{\w+\}\}/m)
  assert.ok(html.includes('<title>A &lt;dot&gt;</title>') && html.includes('<math') && html.includes('split } = helpers'))
  writeFileSync(file, "import three from 'three'\nexport const scene = {}\nexport const page = {}")
  await assert.rejects(pack(file), /only "import/)
  rmSync(folder, { recursive: true })
})

/* Just enough of a browser for the player: canvases that can be switched off, and a screen we scroll by hand */
const frames = []
let now = performance.now()
let scroll = null
class Canvas {
  style = {}
  clientWidth = 300
  clientHeight = 300
  heard = {}
  addEventListener(name, action) { this.heard[name] = action }
  cloneNode() { return new Canvas() }
  getContext() { return null }
  replaceWith() {}
  remove() {}
}
class Observer { observe() {} disconnect() {} }
Object.assign(globalThis, {
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false }),
  document: { createElement: () => new Canvas() },
  requestAnimationFrame: action => frames.push(action),
  ResizeObserver: class extends Observer { constructor(tell) { super(); this.observe = () => tell() } },
  IntersectionObserver: class extends Observer { constructor(tell) { super(); scroll = tell } },
})
const { motion, play } = await import('./lib/play.js')
const pass = seconds => { for (let i = 0; i < seconds * 20; i++) frames.shift()?.((now += 50)) }

/** Play something that only counts how often it is started */
function perform() {
  const count = { starts: 0 }
  const run = play({ defaults: { size: 1 }, create: () => { count.starts++; if (count.refuse) throw new Error('no WebGL'); return { frame() {} } } }, { append() {} })
  const tell = scroll
  return { run, count, show: isIntersecting => tell([{ isIntersecting }]), switchOff: () => run.canvas.heard.webglcontextlost() }
}

test('an animation the browser switched off starts over once it is back on screen', () => {
  const { run, count, show, switchOff } = perform()
  const first = run.canvas
  show(true); pass(1)
  assert.equal(count.starts, 1)
  show(false); switchOff(); run.set({ size: 2 }); pass(1)
  assert.equal(count.starts, 1, 'nothing happens while nobody is looking')
  show(true); pass(0.1)
  assert.equal(count.starts, 2)
  assert.notEqual(run.canvas, first, 'a canvas that was switched off never draws again')
  assert.equal(run.state.size, 2, 'settings are kept')
  run.stop()
})

test('animations that keep losing out in plain sight try less and less often', () => {
  const { run, count, show, switchOff } = perform()
  show(true); pass(1)
  for (const [round, wait] of [0, 1, 3].entries()) {
    switchOff(); pass(wait * 0.9)
    assert.equal(count.starts, round + 1, `should still be waiting, ${wait} s`)
    pass(wait * 0.1 + 0.1)
    assert.equal(count.starts, round + 2, `should be back after ${wait} s`)
  }
  pass(100); switchOff(); pass(0.1)
  assert.equal(count.starts, 5, 'old trouble is forgotten')
  run.stop()
})

test('an animation that worked before is not given up when WebGL is missing for a moment', () => {
  const { run, count, show, switchOff } = perform()
  show(true); pass(1)
  count.refuse = true; switchOff(); pass(0.5)
  assert.equal(count.starts, 2, 'tries at once')
  count.refuse = false; pass(1)
  assert.equal(count.starts, 3, 'and again a second later')
  run.stop()
})

test('a slow machine gets fewer pixels, a phone that saves power keeps them all', () => {
  const width = cost => { // cost: seconds per frame at a given number of pixels
    const run = play({ heavy: true, defaults: {}, create: () => ({ frame() {} }) }, { append() {} })
    scroll([{ isIntersecting: true }])
    for (let i = 0; i < 600; i++) frames.shift()?.((now += cost((run.canvas.width / 300) ** 2) * 1000))
    run.stop()
    return run.canvas.width
  }
  assert.ok(width(pixels => 0.004 + 0.05 * pixels) < 230, 'slow because of the pixels')
  assert.equal(width(() => 1 / 30), 300, 'never more than 30 frames a second')
  assert.equal(width(() => 1 / 60), 300, 'fast enough')
})

test('with animations turned off, a changed setting still arrives at its new picture', () => {
  let shown = 0
  const run = play({ defaults: { goal: 0 }, create: ({ state }) => ({ frame(dt) { assert.ok(dt <= 0.05); shown += (state.goal - shown) * (1 - Math.exp(-dt * 6)) } }) }, { append() {} })
  motion.on = false
  scroll([{ isIntersecting: true }]); pass(1)
  run.set({ goal: 1 })
  assert.ok(shown > 0.99)
  motion.on = true
  run.stop()
})
