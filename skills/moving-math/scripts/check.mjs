// node check.mjs birthday.js   packs the scene, opens the page in a hidden Chrome and reports what a visitor would see.
// It also saves birthday.check.png: the page at four moments, after dragging, with every control moved, and on a phone.
//
// node check.mjs birthday.js "set people=70, wait 2" "hover .3 .4" "drag .3 .4 .7 .6"   only takes the pictures you ask for,
// one per quoted text, each from a fresh start, and saves birthday.show.png. The steps are
//   wait seconds   set key=value   hover x y   drag x1 y1 x2 y2 (keeps holding)   let go   click name-of-a-control   phone
// with x and y from 0 to 1 across the stage. This also works for any other .html page, for example one with a demo in it.
//
// node check.mjs sketch-1.js sketch-2.js sketch-3.js   puts several rough scenes next to each other, after 1, 4 and 8 seconds, in sketches.png
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { open, sleep } from './browser.mjs'
import { pack } from './pack.mjs'

const given = process.argv.slice(2)
const sketches = given.filter(a => /^[^\s=]+\.(m?js|html)$/.test(a)) // more than one file: only compare them
const [file] = given
const wishes = given.slice(1).filter(a => !sketches.includes(a))
if (!file) { console.log('node check.mjs scene.js ["set people=70, wait 2" …]'); process.exit(1) }

/* ---- A clock we wind by hand and dice that always fall the same way, so two visits can be compared ---- */
const CLOCK = `(() => {
  const paint = requestAnimationFrame.bind(window)
  let now = 1000, due = [], seed = 7
  performance.now = () => now
  window.requestAnimationFrame = f => due.push(f)
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  window.waiting = () => due.length
  window.pass = async seconds => {
    for (let left = Math.round(seconds * (window.rate ?? 45)); left > 0; left -= 10) await new Promise(done => paint(() => {
      for (let i = 0; i < Math.min(10, left); i++) { now += 1000 / (window.rate ?? 45); const run = due; due = []; for (const f of run) f(now) }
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
const reach = (name, box) => { // how far the picture spreads, and how many edges of the stage it touches
  const d = pixels(name, box), W = 320, H = d.length / 4 / W, tally = new Map(); for (let i = 0; i < d.length; i += 4) { const key = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3; tally.set(key, (tally.get(key) ?? 0) + 1) }
  const [ground] = [...tally].sort((a, b) => b[1] - a[1])[0], [r, g, b] = [ground >> 10, ground >> 5 & 31, ground & 31].map(v => v * 8 + 4), across = new Uint16Array(W), down = new Uint16Array(H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - g), Math.abs(d[i + 2] - b)) > 26) { across[x]++; down[y]++ } }
  const span = (list, other) => { const a = [...list].findIndex(n => n > 1), z = list.length - 1 - [...list].reverse().findIndex(n => n > 1), full = part => Math.max(...part) > other * 0.07; return a < 0 ? [0, 0, 0] : [(z - a + 1) / list.length, full(list.slice(0, 4)), full(list.slice(-4))] } // a thin line that runs off the stage does not count
  const [wide, left, right] = span(across, H), [high, top, bottom] = span(down, W); return { wide, high, edges: left + right + top + bottom }
}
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
let loose = 0
const say = (ok, what, detail, advice, soft) => { report.push(`${ok ? 'ok  ' : soft ? 'LOOK' : 'FIX '} ${what.padEnd(11)} ${detail}${ok || !advice ? '' : `\n     ${advice}`}`); if (!ok) soft ? loose++ : failed++ }
const percent = v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`

/* ---- The visit ---- */
if (sketches.length > 1) {
  const folder = mkdtempSync(join(tmpdir(), 'moving-math-sketches-'))
  const packed = []
  for (const sketch of sketches) try { packed.push([basename(sketch).replace(/\.\w+$/, ''), /\.html$/.test(sketch) ? resolve(sketch) : (await pack(resolve(sketch), join(folder, basename(sketch) + '.html'), { sketch: true })).out]) } catch (error) { console.error(error.message) }
  const browser = await open()
  const giveUp = setTimeout(() => { console.error('Stopped after 150 seconds. One of them is far too heavy'); browser.close().then(() => process.exit(1)) }, 150000)
  const judge = await browser.tab()
  const { send, run } = await browser.tab()
  await judge.run(JUDGE.replaceAll('const ', 'var '))
  await send('Page.enable')
  await send('Page.bringToFront')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: EARS })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK + (browser.simple ? ';window.rate = 20' : '') })
  await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 600, deviceScaleFactor: 1, mobile: false })
  const pages = []
  for (const [name, page] of packed) {
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: pathToFileURL(page).href + '#bare' })
    for (let i = 0; i < 120 && !(await run('!!window.movingMath?.run && waiting() > 0').catch(() => false)); i++) await sleep(40)
    let at = 0
    for (const t of [1, 4, 8]) {
      await run(s => pass(s), t - at).catch(() => {})
      at = t
      await judge.run((n, p, w) => keep(n, p, w), `${name}${t}`, (await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 960)
      pages.push([`${name}${t}`, `${name}, after ${t} s`])
    }
    const trouble = await run('trouble').catch(() => ['the page did not start'])
    if (trouble.length) console.log(`${name}: ${[...new Set(trouble)].slice(0, 3).join(' | ')}`)
  }
  const picture = join(dirname(resolve(sketches[0])), 'sketches.png')
  writeFileSync(picture, Buffer.from(await judge.run(w => sheet(w), pages), 'base64'))
  clearTimeout(giveUp)
  await browser.close()
  rmSync(folder, { recursive: true, force: true })
  console.log(`${picture}\nOpen it next to references/gallery.jpg. Which one would make you stop? If none, throw all of them away and think again.`)
  process.exit()
}

let html = resolve(file)
if (!/\.html$/.test(html)) try { html = (await pack(html)).out } catch (error) { console.error(error.message); process.exit(1) }
const outside = `Commands here seem to run in a sandbox that keeps the browser from working. Ask the person for permission to run this very command outside of the sandbox:\n  node ${process.argv.slice(1).map(a => (/[^\w./-]/.test(a) ? JSON.stringify(a) : a)).join(' ')}\nDo not hand the page over before you have looked at the pictures.`
const browser = await open().catch(error => {
  console.error(error.problems?.length ? `Packed ${html}, but no browser would start:\n  ${error.problems.join('\n  ')}\n\n${outside}` : `Packed ${html}, but found no Chrome, Chromium or Edge to look at it with. Set CHROME_PATH, or open the page yourself and go through the questions in SKILL.md by eye.`)
  process.exit(2)
})
let [WIDE, HIGH] = [1280, 800]
let rough = false // drawing without a graphics card: smaller pictures and fewer frames, or it takes forever
const stop = seconds => setTimeout(() => { console.error(`Stopped after ${seconds} seconds. The scene is probably far too heavy, or it hangs`); browser.close().then(() => process.exit(1)) }, seconds * 1000)
let giveUp = stop(100)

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

  async function visit(width = WIDE, height = HIGH, dpr = 1) {
    if (rough) dpr = 1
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
  const snap = async (name, wide = WIDE) => { await judge.run((n, p, w) => keep(n, p, w), name, (await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, wide); for (const t of await run('trouble')) trouble.add(t) }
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
      await snap(`wish${i}`, phone ? 375 : WIDE)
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
  let box = await area()
  const began = Date.now()
  await run('pass(0.4)')
  let cost = (Date.now() - began) / 18
  if (cost > 70 && browser.simple) {
    [WIDE, HIGH, rough] = [800, 500, true]
    clearTimeout(giveUp)
    giveUp = stop(280)
    await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.rate = 20' })
    await visit()
    box = await area()
    const again = Date.now()
    await run('pass(0.4)')
    cost = (Date.now() - again) / 8
    if (cost > 450) {
      console.error(`One frame takes ${Math.round(cost)} ms, because the only browser that starts here draws without a graphics card. ${outside}`)
      clearTimeout(giveUp)
      await browser.close()
      process.exit(2)
    }
  } else if (cost > 70) {
    console.log(`FIX  speed       one frame takes about ${Math.round(cost)} ms, and there are 16 to spend. Nothing else was checked.\n     Usual reasons: text drawn at many sizes (stamp the digits instead), thousands of paths (stamp shapes, or use WebGL), or heavy work repeated in every frame.`)
    clearTimeout(giveUp)
    await browser.close()
    process.exit(1)
  }
  let at = 0.4
  const moments = rough ? [0.4, 3, 8, 12, 13] : [0.4, 3, 8, 19, 20]
  let most = [0, 0] // the biggest change within half a second, and when
  let early = 0 // the biggest one in the first nine seconds, before most people have left
  const watch = async () => {
    await snap('now')
    const change = await ask((b, first) => { const c = first ? 0 : changed('before', 'now', b); pictures.last = pictures.before ?? pictures.now; pictures.before = pictures.now; return c }, box, at < 0.5)
    if (at < 9) early = Math.max(early, change)
    if (change <= most[0]) return
    most = [change, at]
    await ask(() => { pictures.most = pictures.now; pictures.prior = pictures.last })
  }
  for (const t of moments) {
    while (!rough && t - at > 0.75) { await run('pass(0.5)'); at += 0.5; await watch() }
    await run(s => pass(s), t - at)
    at = t
    if (!rough) await watch()
    await snap(`t${t}`)
    if (t !== moments[3]) pages.push([`t${t}`, `after ${t} s`])
  }
  const [begin, moved, late, full] = await ask((b, m, n) => [filled('t0.4', b), changed('t3', 't8', b), changed(m, n, b), filled('t8', b)], box, `t${moments[3]}`, `t${moments[4]}`)
  say(begin > 0.03, 'opening', `${percent(begin)} of the stage is drawn after 0.4 s`, 'An empty stage loses people. Have something there from the first frame.')
  say(full > 0.12, 'size', `${percent(full)} of the stage is not plain background`, 'Too small or too thin. Let it fill the stage, and crop it rather than shrink it.')
  if (!rough) {
    if (most[0]) pages.splice(3, 0, ['prior', 'just before the biggest moment'], ['most', `the biggest moment, at ${most[1].toFixed(1)} s`])
    say(most[0] > 0.12, 'moment', `the biggest change in half a second is ${percent(most[0])} of the stage, at ${most[1].toFixed(1)} s`, 'Nothing dramatic happens. Where is the cliff? When it comes, the whole picture should answer: snap, burst, fall apart, flip.', true)
    if (most[0] > 0.12) say(early > most[0] * 0.55, 'early', `in the first nine seconds, up to ${percent(early)} changes at once`, `The best part comes at ${most[1].toFixed(1)} s, and most people have left by then. Start closer to it.`, true)
  }
  const spread = (await Promise.all(['t3', 't8', `t${moments[4]}`].map(t => ask((t, b) => reach(t, b), t, box)))).sort((a, b) => a.edges - b.edges || a.wide + a.high - b.wide - b.high)[1]
  say(spread.edges > 0 || Math.max(spread.wide, spread.high) > 0.96, 'close', `the picture spans ${percent(spread.wide)} of the width and ${percent(spread.high)} of the height, and touches ${spread.edges} edges`, 'It floats in the middle with air on every side, like a product photo. Make it so big that an edge of the stage cuts it, or let there be so many that they fill the stage.', true)
  const added = await run(() => { const q = (s, root = document) => root.querySelectorAll(s).length; return document.querySelector('main.about') && { stage: q('.view *:not(canvas):not(.broken)'), panel: [...document.querySelector('main.about').children].filter(e => !e.matches('h1, .text, .hint, .controls, .formula, .end')).length, page: [...document.body.children].filter(e => !e.matches('main.about, .view, script')).length, styles: q('style') - 1 } })
  if (added) { const n = added.stage + added.panel + added.page; say(!n && !added.styles, 'page', n || added.styles ? `the scene adds ${n} elements${added.styles ? ' and a style sheet of its own' : ''} to the page` : 'nothing was added to it', 'The page is finished and the same for every animation. Take out headers, legends, captions, timelines, play buttons and statistics. Draw it on the canvas if the picture needs it, say it in text or hint, or leave it out. Spend the time on the picture.') }
  say(moved > 0.01 && late > 0.002, 'moves alone', `${percent(moved)} changed from 3 s to 8 s, ${percent(late)} in the last second of ${moments[4]}`, late > 0.002 ? 'It hardly moves on its own.' : 'It has come to rest. Keep it going, or start it over.')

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
  const long = await run(() => { const t = document.querySelector('.text')?.textContent ?? '', han = (t.match(/[\u4e00-\u9fff]/g) ?? []).length; return han > 20 ? (han > 95 ? `${han} characters, and about 90 is the most` : '') : t.split(/\s+/).length > 50 ? `${t.split(/\s+/).length} words, and about 45 is the most` : '' })
  if (long) say(false, 'text', `the explanation has ${long}`, 'Say what they see, then why, and stop there.', true)
  if (phone.words > 0) say(false, 'words', `the hint and the first control do not fit on a phone: ${Math.ceil(phone.words / 26)} ${phone.words > 26 ? 'lines' : 'line'} too long`, 'One line is about 7 English words or 20 Chinese characters.')

  // At real speed, on a sharp screen
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
  if (browser.simple) say(true, 'speed', 'not measured, this browser draws without a graphics card')
  await visit(...(rough ? [] : [1440, 900, 2]))
  if (!browser.simple) {
  await sleep(1200)
  const speed = await run(() => new Promise(done => {
    const gaps = []
    let last = 0
    const beat = t => { if (last) gaps.push(t - last); last = t; if (gaps.length < 150 && performance.now() - began < 4000) requestAnimationFrame(beat); else done({ fps: Math.round(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)), slow: gaps.filter(g => g > 34).length }) }
    const began = performance.now()
    requestAnimationFrame(beat)
  }))
  say(speed.fps >= 50, 'speed', `${speed.fps} frames a second, ${speed.slow} slow ones`, 'Draw less per frame, or write heavy: true next to defaults if every pixel is computed.')
  }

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
  console.log(`${report.join('\n')}\n\npage      ${html}\npictures  ${picture}\n\n${failed ? `${failed} to fix.` : 'Nothing is technically wrong.'}${loose ? ` ${loose} to look into: change it, or have a reason not to.` : ''} Now open the pictures. Put them next to references/gallery.jpg: would yours hold up between those? If this is the first version that works, it is not finished: now comes "Push it" in SKILL.md.`)
} finally {
  clearTimeout(giveUp)
  await browser.close()
}
process.exit(failed ? 1 : 0)
