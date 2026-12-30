// node check.mjs birthday.js   packs the scene, opens the page in a hidden Chrome and reports what a visitor would see.
// It also saves birthday.check.png: the page at four moments, after dragging, with every control moved, and on a phone.
//
// node check.mjs birthday.js "set people=70, wait 2" "hover .3 .4" "drag .3 .4 .7 .6"   only takes the pictures you ask for,
// one per quoted text, each from a fresh start, and saves birthday.show.png. The steps are
//   wait seconds   set key=value   hover x y   drag x1 y1 x2 y2 (keeps holding)   let go   click name-of-a-control   phone
// with x and y from 0 to 1 across the stage. This also works for any other .html page, for example one with a demo in it.
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { findChrome, open, sleep } from './browser.mjs'
import { pack } from './pack.mjs'

const [file, ...wishes] = process.argv.slice(2)
if (!file) { console.log('node check.mjs scene.js ["set people=70, wait 2" …]'); process.exit(1) }
if (typeof WebSocket === 'undefined') { console.error('This needs Node 22 or newer'); process.exit(1) }

/* ---- A clock we wind by hand and dice that always fall the same way, so two visits can be compared ---- */
const CLOCK = `(() => {
  const paint = requestAnimationFrame.bind(window)
  let now = 1000, due = [], seed = 7
  performance.now = () => now
  window.requestAnimationFrame = f => due.push(f)
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  window.waiting = () => due.length
  window.pass = async seconds => {
    for (let left = Math.round(seconds * 45); left > 0; left -= 10) await new Promise(done => paint(() => {
      for (let i = 0; i < Math.min(10, left); i++) { now += 1000 / 45; const run = due; due = []; for (const f of run) f(now) }
      paint(() => done())
    }))
  }
})()`
const EARS = `window.trouble = []; addEventListener('error', e => { if (!/ResizeObserver/.test(e.message)) trouble.push(e.message) }); addEventListener('unhandledrejection', e => trouble.push(String(e.reason)))
{ const say = console.error; console.error = (...a) => { trouble.push(a.map(String).join(' ')); say(...a) } }
for (const kind of ['fillText', 'strokeText']) { const write = CanvasRenderingContext2D.prototype[kind]; CanvasRenderingContext2D.prototype[kind] = function (text, ...rest) { if (/NaN|undefined|Infinity/.test(text) && !trouble.some(t => t.startsWith('The stage says'))) trouble.push('The stage says "' + text + '"'); return write.call(this, text, ...rest) } }`

/* ---- Compare pictures inside the browser, so nothing has to be installed ---- */
const JUDGE = `
const pictures = {}
const pixels = (name, [x, y, w, h]) => { const p = pictures[name], k = p.width / p.wide, c = new OffscreenCanvas(320, Math.round(320 * h / w)), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(p.image, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height).data }
const keep = async (name, png, wide) => { const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()); pictures[name] = { image, width: image.width, height: image.height, wide } }
const filled = (name, box) => { const d = pixels(name, box), tally = new Map(); for (let i = 0; i < d.length; i += 4) { const key = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3; tally.set(key, (tally.get(key) ?? 0) + 1) } return 1 - Math.max(...tally.values()) / (d.length / 4) }
const changed = (a, b, box) => { const p = pixels(a, box), q = pixels(b, box); let n = 0; for (let i = 0; i < p.length; i += 4) n += Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 20; return n / (p.length / 4) }
const sheet = async (wide, phone, small) => {
  const W = 1540, gap = 10, across = phone ? (wide.length > 9 ? 4 : 3) : Math.min(3, Math.ceil(Math.sqrt(wide.length))), full = phone ? W - 260 : W, col = (full - gap * (across + 1)) / across, row = col * 0.625 + 26, rows = Math.ceil(wide.length / across)
  const c = new OffscreenCanvas(W, Math.max(rows * (row + gap) + gap, phone ? 740 : 0)), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.font = '600 15px sans-serif'; g.imageSmoothingQuality = 'high'
  const put = (name, label, x, y, w, inRow) => { const p = pictures[name], fit = inRow && p.height > p.width ? (row - 26) * p.width / p.height : w; g.fillStyle = '#111'; g.fillText(label.slice(0, Math.floor(w / 8)), x, y + 16); g.drawImage(p.image, x, y + 24, fit, fit * p.height / p.width) }
  wide.forEach(([name, label], i) => put(name, label, gap + (i % across) * (col + gap), gap + Math.floor(i / across) * (row + gap), col, true))
  if (!phone) return save(c)
  put(phone, 'on a phone', W - 250, gap, 240); put(small, 'as small as in a feed', W - 250, gap + 24 + 240 * pictures[phone].height / pictures[phone].width + 16, 180)
  return save(c)
}
const save = async c => { const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s) }`

const report = []
let failed = 0
const say = (ok, what, detail, advice) => { report.push(`${ok ? 'ok  ' : 'FIX '} ${what.padEnd(11)} ${detail}${ok || !advice ? '' : `\n     ${advice}`}`); if (!ok) failed++ }
const percent = v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`

/* ---- The visit ---- */
let html = resolve(file)
if (!/\.html$/.test(html)) try { html = (await pack(html)).out } catch (error) { console.error(error.message); process.exit(1) }
const program = findChrome()
if (!program) { console.error(`Packed ${html}, but found no Chrome, Chromium or Edge to look at it with. Set CHROME_PATH, or open the page yourself and go through the questions in SKILL.md by eye.`); process.exit(2) }
const browser = await open(program)
const giveUp = setTimeout(() => { console.error('Stopped after 100 seconds. The scene is probably far too heavy, or it hangs'); browser.close().then(() => process.exit(1)) }, 100000)

try {
  const judge = await browser.tab()
  const { send, run } = await browser.tab() // the tab opened last is in front, and only that one gets to paint
  await judge.run(JUDGE.replaceAll('const ', 'var '))
  await send('Page.enable')
  await send('Page.bringToFront')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: EARS })
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
  const url = pathToFileURL(html).href
  const trouble = new Set()
  let lettered = false

  async function visit(width = 1280, height = 800, dpr = 1) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: width < 700 })
    await send('Page.navigate', { url })
    const own = 'document.readyState !== "loading" && !!window.movingMath?.run'
    for (let i = 0; i < (wishes.length && i > 50 && !(await run(own)) ? 0 : 120) && !(await run(`${own} && (!window.waiting || waiting() > 0)`).catch(() => false)); i++) await sleep(40)
    if (!(await run(own)) && wishes.length) return
    if (!(await run(own))) throw new Error(`The page did not start: ${(await run('trouble')).join(' | ') || 'no error was reported'}`)
    await run('movingMath.ready')
    if (!lettered) { // the first time, give the fonts a moment to arrive. Afterwards the browser remembers them
      for (let i = 0; i < 50 && (await run('document.querySelector("link[rel=stylesheet]")?.media')) === 'print'; i++) await sleep(100)
      await sleep(200) // only now does the page begin to ask for the letters it needs
      lettered = true
    }
    await run('Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(() => 0)')
  }
  const snap = async (name, wide = 1280) => { await judge.run((n, p, w) => keep(n, p, w), name, (await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, wide); for (const t of await run('trouble')) trouble.add(t) }
  const area = () => run(() => { const r = document.querySelector('.view')?.getBoundingClientRect() ?? { x: 0, y: 0, width: innerWidth, height: innerHeight }; return [r.x, r.y, r.width, r.height] })
  const ask = (fn, ...args) => judge.run(fn, ...args)
  const pages = []

  const spot = ([x, y], [left, top, w, h]) => ({ x: left + w * x, y: top + h * y, button: 'left', clickCount: 1 })
  const mouse = (type, at, box, more) => send('Input.dispatchMouseEvent', { type, ...spot(at, box), ...more })
  async function drag([x1, y1, x2, y2], box) {
    await mouse('mousePressed', [x1, y1], box)
    for (let i = 1; i <= 8; i++) {
      await mouse('mouseMoved', [x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8], box, { buttons: 1 })
      await run('pass(0.1)')
    }
  }

  // Only the pictures that were asked for
  if (wishes.length) {
    for (const [i, wish] of wishes.entries()) {
      const phone = /\bphone\b/.test(wish)
      await visit(...(phone ? [375, 667, 2] : []))
      const box = await area()
      await run('pass(0.05)') // the animation only starts with its first frame
      let last = [0.5, 0.5]
      for (const step of wish.split(',').map(s => s.trim()).filter(Boolean)) {
        const [, verb, rest] = step.match(/^(wait|set|hover|drag|let go|click|phone)\s*(.*)$/) ?? []
        const numbers = (rest ?? '').split(/\s+/).map(Number)
        if (verb === 'wait') await run(s => pass(s), numbers[0])
        else if (verb === 'set') await run((k, v) => { let value = v; try { value = JSON.parse(v) } catch { /* plain text */ } movingMath.run.set({ [k]: value }) }, ...rest.split(/=(.*)/s).slice(0, 2).map(t => t.trim()))
        else if (verb === 'hover') { await mouse('mouseMoved', numbers, box); await run('pass(0.6)') }
        else if (verb === 'drag') { await drag(numbers, box); last = numbers.slice(2) }
        else if (verb === 'let go') await mouse('mouseReleased', last, box)
        else if (verb === 'click') { if (!(await run(name => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes(name)); b?.click(); return !!b }, rest))) throw new Error(`There is no button called "${rest}"`) }
        else if (verb !== 'phone') throw new Error(`"${step}" is not one of: wait, set, hover, drag, let go, click, phone`)
      }
      await run('pass(0.1)')
      await snap(`wish${i}`, phone ? 375 : 1280)
    }
    const png = await judge.run(w => sheet(w), wishes.map((w, i) => [`wish${i}`, w]))
    const picture = html.replace(/\.html$/, '.show.png')
    writeFileSync(picture, Buffer.from(png, 'base64'))
    console.log(`${picture}${trouble.size ? `\nerrors: ${[...trouble].slice(0, 4).join('\n        ')}` : ''}`)
    clearTimeout(giveUp)
    await browser.close()
    process.exit(trouble.size ? 1 : 0)
  }

  // Left alone
  await visit()
  const box = await area()
  const began = Date.now()
  await run('pass(0.4)')
  const cost = (Date.now() - began) / 18
  if (cost > 70) {
    console.log(`FIX  speed       one frame takes about ${Math.round(cost)} ms, and there are 16 to spend. Nothing else was checked.\n     Usual reasons: text drawn at many sizes (stamp the digits instead), thousands of paths (stamp shapes, or use WebGL), or heavy work repeated in every frame.`)
    clearTimeout(giveUp)
    await browser.close()
    process.exit(1)
  }
  let at = 0.4
  for (const t of [0.4, 3, 8, 19, 20]) {
    await run(s => pass(s), t - at)
    at = t
    await snap(`t${t}`)
    if (t !== 19) pages.push([`t${t}`, `after ${t} s`])
  }
  const [begin, moved, late, full] = await ask(b => [filled('t0.4', b), changed('t3', 't8', b), changed('t19', 't20', b), filled('t8', b)], box)
  say(begin > 0.03, 'opening', `${percent(begin)} of the stage is drawn after 0.4 s`, 'An empty stage loses people. Have something there from the first frame.')
  say(full > 0.12, 'size', `${percent(full)} of the stage is not plain background`, 'Too small or too thin. Let it fill the stage, and crop it rather than shrink it.')
  say(moved > 0.01 && late > 0.002, 'moves alone', `${percent(moved)} changed from 3 s to 8 s, ${percent(late)} in the last second of 20`, late > 0.002 ? 'It hardly moves on its own.' : 'It has come to rest. Keep it going, or start it over.')

  const wide = await run(() => { const f = document.querySelector('.formula'); return f.scrollWidth - f.clientWidth })
  if (wide > 2) say(false, 'formula', `it is ${wide} pixels too wide for the panel`, 'Write it shorter or leave it out.')

  // The hand: the same visit twice, once with a drag
  await visit()
  await run('pass(2)')
  await drag([0.4, 0.42, 0.64, 0.58], box)
  await snap('hand')
  await mouse('mouseReleased', [0.64, 0.58], box)
  await run('pass(1.5)')
  await snap('let-go')
  await visit()
  await run('pass(2.8)')
  await snap('no-hand')
  const touch = await ask(b => changed('hand', 'no-hand', b), box)
  pages.push(['hand', 'while dragging'], ['let-go', '1.5 s after letting go'])
  const left = await ask(b => Math.min(filled('hand', b), filled('let-go', b)), box)
  say(touch > 0.005 && left > 0.02, 'hand', `dragging changes ${percent(touch)} of the stage`, left > 0.02 ? 'Dragging on the picture does next to nothing. The picture itself should answer the hand, not only the sliders.' : 'Dragging wipes the stage clean.')

  // Every control, moved to its other end
  const controls = await run(() => [...document.querySelectorAll('.controls input, .controls button')].map((e, i) => ({ i, name: (e.closest('div, fieldset')?.querySelector('label, legend')?.firstChild?.textContent ?? '') || e.textContent, kind: e.type, on: e.getAttribute('aria-pressed'), was: e.value })))
  const tried = new Set()
  const touchControl = i => run(i => {
    const e = document.querySelectorAll('.controls input, .controls button')[i]
    if (e.type === 'range') e.value = +e.value - e.min > e.max - e.value ? e.min : e.max
    else if (e.type === 'text') e.value = 'Euler'
    else return e.click()
    e.dispatchEvent(new Event('input', { bubbles: true }))
  }, i)
  for (const c of controls) {
    if (c.on === 'true' || (c.on === 'false' && tried.has(c.name))) continue // one other choice per group is enough
    tried.add(c.name)
    const button = c.kind === 'button' && c.on === null
    // A button such as "start over" does nothing on a fresh page, so make a mess first
    const upset = async () => {
      await visit()
      await run('pass(1)')
      if (!button) return
      await drag([0.35, 0.4, 0.7, 0.6], box)
      await mouse('mouseReleased', [0.7, 0.6], box)
      for (const other of controls) if (other.kind === 'range') await touchControl(other.i)
      await run('pass(0.4)')
    }
    await upset()
    await touchControl(c.i)
    if (c.kind === 'text') await sleep(500)
    await run('pass(1.8)')
    await snap(`control${c.i}`)
    let empty = false
    if (button) { await upset(); await run('pass(1.8)'); await snap('untouched') } else if (c.kind !== 'text') { // and back again, which is where things tend to break
      const home = controls.find(o => o.on === 'true' && o.name === c.name)?.i ?? c.i
      await run((i, was) => { const e = document.querySelectorAll('.controls input, .controls button')[i]; if (e.type !== 'range') return e.click(); e.value = was; e.dispatchEvent(new Event('input', { bubbles: true })) }, home, c.was)
      await run('pass(1.8)')
      await snap('back')
      empty = (await ask(b => filled('back', b), box)) < 0.02
    }
    const effect = await ask((n, m, b) => changed(n, m, b), `control${c.i}`, button ? 'untouched' : 'no-hand', box)
    if (pages.length < 12) pages.push([`control${c.i}`, `${c.name} ${button ? 'pressed' : 'changed'}`])
    say(effect > 0.003 && !empty, 'control', `"${c.name}" changes ${percent(effect)} of the stage`, empty ? 'Moved there and back again, it leaves an empty stage.' : button ? 'Pressing it makes no visible difference, not even after things were moved around.' : 'Moving it to the other end makes no visible difference.')
  }

  // On a phone
  await visit(375, 667, 2) // what a browser leaves of a common phone
  await run('pass(3)')
  await snap('phone', 375)
  const phone = await run(() => ({ wide: document.documentElement.scrollWidth - innerWidth, stage: document.querySelector('.view').clientHeight / innerHeight, words: Math.max(...[...document.querySelectorAll('.hint, .controls > :first-child')].map(e => e.getBoundingClientRect().bottom)) - innerHeight + 8 }))
  const small = await ask(b => filled('phone', b), await area())
  say(phone.wide <= 0 && phone.stage > 0.4 && small > 0.08, 'phone', `the stage takes ${percent(phone.stage)} of the screen and ${percent(small)} of it is drawn`, 'Look at the phone picture: something is cut off, too small, or scrolls sideways.')
  if (phone.words > 0) say(false, 'words', `the hint and the first control do not fit on a phone: ${Math.ceil(phone.words / 26)} ${phone.words > 26 ? 'lines' : 'line'} too long`, 'One line is about 7 English words or 20 Chinese characters.')

  // At real speed, on a sharp screen
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
  await visit(1440, 900, 2)
  await sleep(1200)
  const speed = await run(() => new Promise(done => {
    const gaps = []
    let last = 0
    const beat = t => { if (last) gaps.push(t - last); last = t; if (gaps.length < 150 && performance.now() - began < 4000) requestAnimationFrame(beat); else done({ fps: Math.round(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)), slow: gaps.filter(g => g > 34).length }) }
    const began = performance.now()
    requestAnimationFrame(beat)
  }))
  say(speed.fps >= 50, 'speed', `${speed.fps} frames a second, ${speed.slow} slow ones`, 'Draw less per frame, or write heavy: true next to defaults if every pixel is computed.')

  const facts = await run(() => movingMath.facts.map(([claim, test]) => { try { return [claim, !!test()] } catch (e) { return [`${claim} (${e.message})`, false] } }))
  if (!facts.length) say(false, 'facts', 'none', 'Export facts: what the page claims, each with a small calculation that proves it.')
  for (const [claim, ok] of facts) say(ok, 'fact', claim, 'The picture or the words say something the numbers do not.')
  for (const t of await run('trouble')) trouble.add(t)
  const words = await run(() => document.body.innerText.match(/\S*(NaN|undefined|Infinity)\S*/)?.[0])
  if (words) trouble.add(`The page says "${words}"`)
  say(!trouble.size, 'errors', trouble.size ? [...trouble].slice(0, 4).join('\n     ') : 'none')

  const png = await judge.run((w, p, s) => sheet(w, p, s), pages, 'phone', 't8')
  const picture = html.replace(/\.html$/, '.check.png')
  writeFileSync(picture, Buffer.from(png, 'base64'))
  console.log(`${report.join('\n')}\n\npage      ${html}\npictures  ${picture}\n${failed ? `\n${failed} to fix.` : '\nNothing is technically wrong.'} Now look at the pictures: only your eyes can tell whether it is any good.`)
} finally {
  clearTimeout(giveUp)
  await browser.close()
}
process.exit(failed ? 1 : 0)
