// The half of record.mjs that runs in the browser: plays the animations step by step and hands over every picture
import { demos } from '../demos/index.js'
import { asked, homes, opening } from '../seo/paths.js'

const FPS = 20
const FADE = 8 // so many frames after the end melt into the beginning, and the loop has no seam

/** The best seconds of each animation. warm: skip so many, take: show so many, speed: how fast. Without an entry you get the first six */
const small = { w: 480, h: 320 }
const LOOPS = {
  birthday: { warm: 0.25, take: 5.6, speed: 1.05, crf: 38 },
  eigenvectors: { take: 7.6, speed: 1.3 },
  slide: { warm: 4.35, take: 4.75 },
  rainbow: { warm: 1, take: 13.4, speed: 1.9, crf: 41 },
  primes: { take: 6.2, speed: 1.1 },
  honeycomb: { warm: 0.1, take: 7.4, speed: 1.15, skip: [3.4, 8.4] }, // nothing moves in between
  pagerank: { warm: 1.9, take: 5.6, crf: 40 },
  planets: { warm: 0.15, take: 5.5, crf: 44 },
  sky: { warm: 2, take: 10.6, speed: 1.8, crf: 40 },
  doors: { take: 11.84, speed: 1.9, crf: 40 },
  fourier: { ...small, take: 10.4, speed: 1.75, options: { words: ['Euler'] }, wait: 2500 },
  julia: { ...small, warm: 9, take: 6, crf: 38 },
  sunflower: { ...small, t: 3, take: 7.4, speed: 1.35 },
  hopf: { ...small, warm: 1.2, take: 6.5, speed: 1.2 },
  pendulum: { ...small, warm: 1.1, take: 8.2, speed: 1.2 },
  turing: { ...small, take: 5.6, options: { recipe: 'leopard' } },
  hyperbolic: { ...small, warm: 2, take: 6, speed: 1.1, crf: 38 },
  descent: { ...small, warm: 3.5, take: 5.5, speed: 1.1 },
  complex: { ...small, warm: 2, take: 6, speed: 1.3 },
  derivative: { ...small, warm: 1, take: 6, speed: 1.1, options: { label: 'slope' } },
}

/** The four in the header of the README: when they start and how fast they go, so that each reaches its best moment in time */
const HEADER = [['planets', 0.3, 1.1], ['birthday', 0.7, 1.25], ['sky', 3.2, 1.1], ['pagerank', 1.9, 1.35]]
const TYPED = 0.95, SENT = 1.2, OPENED = 2.15, EACH = 3.9 // seconds from the first letter of one request to the first of the next

const wait = ms => new Promise(done => setTimeout(done, ms))
const find = id => demos.find(d => d.id === id)
const save = canvas => new Promise((ok, no) => canvas.toBlob(png => fetch('/frame' + location.search, { method: 'POST', body: png }).then(ok, no)))

/** A canvas of this size, and its pen */
function paper(w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const x = canvas.getContext('2d')
  x.imageSmoothingQuality = 'high'
  return [canvas, x]
}

/** Fonts have to be there before the first letter is drawn, and chance has to repeat itself */
async function prepare() {
  const say = Object.values(homes).flatMap(home => [...home.heading, home.more]).join('') + demos.filter(d => d.ask).map(d => d.ask.en + d.ask.zh).join('')
  await Promise.all(['400 60px "Abril Fatface"', '700 20px "Source Sans 3"', '900 60px "Noto Serif SC"', '700 20px "Noto Sans SC"'].map(font => document.fonts.load(font, say)))
  let seed = 7
  Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
}

/** An animation that only moves when it is told to */
function stage(d, w, h, { dpr = 2, t = 0, options, lang = 'en' } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * dpr), height: Math.round(h * dpr) })
  const view = { w, h, dpr, t }
  const state = { ...d.scene.defaults, ...d.options?.[lang], ready: Promise.resolve(), ...options }
  const scene = d.scene.create({ canvas, state, view, pointer: { x: 0, y: 0, over: false, down: false, hands: false }, wake() {} })
  scene.resize?.()
  return {
    canvas, view,
    step(seconds) {
      for (let left = seconds; left > 1e-6; left -= 1 / 60) {
        const dt = Math.min(1 / 60, left)
        view.t += dt
        scene.frame(dt)
      }
    },
    end() { canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}

/** Save frame after frame. The first ones are held back and saved last, mixed with what comes after the end */
async function record(canvas, count, draw) {
  const start = []
  for (let i = 0; i < count + FADE; i++) {
    draw(i)
    if (i < FADE) {
      const [copy, x] = paper(canvas.width, canvas.height)
      x.drawImage(canvas, 0, 0)
      start.push(copy)
      continue
    }
    if (i >= count) {
      const x = canvas.getContext('2d')
      x.globalAlpha = (i - count) / FADE
      x.drawImage(start[i - count], 0, 0)
      x.globalAlpha = 1
    }
    await save(canvas)
  }
}

export const quality = id => LOOPS[id]?.crf ?? 36

export async function loop(id) {
  await prepare()
  const d = find(id)
  const { w = 600, h = 400, warm = 0, take = 6, speed = 1, skip, t, options, wait: pause = 300 } = LOOPS[id] ?? {}
  const live = stage(d, w, h, { t, options })
  const [canvas, x] = paper(w, h)
  let jump = skip
  await wait(pause)
  live.step(warm || 0.02)
  await record(canvas, Math.round((take / speed) * FPS), () => {
    live.step(speed / FPS)
    if (jump && live.view.t > jump[0]) { live.step(jump[1] - jump[0]); jump = null }
    x.fillStyle = d.bg
    x.fillRect(0, 0, w, h)
    x.drawImage(live.canvas, 0, 0, w, h)
  })
  live.end()
}

/** One small picture per second, to find the best part of an animation */
export async function sheet(id, seconds = 24) {
  await prepare()
  const d = find(id)
  const [w, h, across] = [300, 200, 6]
  const live = stage(d, w * 2, h * 2, { dpr: 1 })
  const [canvas, x] = paper(w * across, h * Math.ceil(seconds / across))
  await wait(300)
  for (let i = 0; i < seconds; i++) {
    live.step(i ? 1 : 0.02)
    const [left, top] = [(i % across) * w, Math.floor(i / across) * h]
    x.fillStyle = d.bg
    x.fillRect(left, top, w, h)
    x.drawImage(live.canvas, left, top, w, h)
    x.fillStyle = d.ink
    x.font = '700 18px sans-serif'
    x.fillText(`${i} s`, left + 8, top + h - 10)
  }
  await save(canvas)
  live.end()
}

/** The first screen of the site on one canvas: the headline, a request in its bubble, and the animation it turns into */
function poster(lang, w, h, cast) {
  const zh = lang === 'zh'
  const k = h / 480
  const [canvas, x] = paper(w, h)
  const left = Math.round(w * 0.45) // where the picture begins
  const side = 38 * k
  const { heading, more } = homes[lang]
  const big = (zh ? 75 : 60) * k
  const row = big * (zh ? 1.12 : 1.06)
  const text = (zh ? 18.5 : 19) * k
  const line = text * 1.4
  const serif = `${zh ? '900' : '400'} ${big}px ${zh ? '"Noto Serif SC"' : '"Abril Fatface"'}`
  const sans = `700 ${text}px ${zh ? '"Noto Sans SC"' : '"Source Sans 3"'}`
  const mix = (a, b, t) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)).join(' ')})`

  x.font = sans
  for (const act of cast) { // break the request into lines
    act.lines = ['']
    for (const part of zh ? asked(act.d, lang) : asked(act.d, lang).split(/(?<= )/)) {
      if (x.measureText((act.lines.at(-1) + part).trimEnd()).width > left - side - 44 * k && !'，。？！、'.includes(part)) act.lines.push('')
      act.lines[act.lines.length - 1] += part
    }
    act.wide = Math.max(...act.lines.map(l => x.measureText(l.trimEnd()).width)) + 40 * k
    act.high = act.lines.length * line + 22 * k
  }
  const cut = more.search(/[,，]/) + 1
  const second = x.measureText(more).width > left - side - 12 * k ? [more.slice(0, cut), more.slice(cut).trim()] : [more]
  const top = (h - row * heading.length - 34 * k - second.length * line - Math.max(...cast.map(act => act.high))) / 2
  const below = top + row * heading.length + 12 * k
  const under = below + second.length * line + 18 * k

  function picture({ d, live }) {
    x.fillStyle = d.bg
    x.fillRect(0, 0, w, h)
    x.drawImage(live.canvas, left, 0, w - left, h)
    if (!d.fade) return
    const shade = x.createLinearGradient(left, 0, left + 46 * k, 0)
    shade.addColorStop(0, d.bg)
    shade.addColorStop(1, d.bg + '00')
    x.fillStyle = shade
    x.fillRect(left - 1, 0, 47 * k, h)
  }

  /** u seconds after the first letter of act's request, which takes over from old */
  function paint(act, old, u) {
    const open = Math.min(1, Math.max(0, (u - SENT) / (OPENED - SENT)))
    const [cx, cy] = [side + act.wide / 2, under + act.high / 2]
    if (open < 1) picture(old)
    if (open > 0) {
      x.save()
      x.beginPath()
      x.arc(cx, cy, (open < 0.5 ? 4 * open ** 3 : 1 - (2 - 2 * open) ** 3 / 2) * Math.hypot(w, h), 0, 7)
      x.clip()
      picture(act)
      x.restore()
    }
    const turn = Math.min(1, Math.max(0, (u - SENT - 0.12) / 0.4))
    const [ink, ground] = [mix(old.d.ink, act.d.ink, turn), mix(old.d.bg, act.d.bg, turn)]

    x.fillStyle = ink
    x.font = serif
    x.letterSpacing = `${-big * 0.01}px`
    heading.forEach((words, i) => x.fillText(words, side - big * 0.03, top + row * i + big * (zh ? 0.92 : 0.82)))
    x.letterSpacing = '0px'
    x.font = sans
    second.forEach((words, i) => x.fillText(words, side, below + line * (i + 0.73)))

    const pop = u > SENT && u < SENT + 0.4 ? 1 + 0.05 * Math.sin(((u - SENT) / 0.4) * Math.PI) : 1
    x.save()
    x.translate(cx, cy)
    x.scale(pop, pop)
    x.translate(-act.wide / 2, -act.high / 2)
    x.beginPath()
    x.roundRect(0, 0, act.wide, act.high, [24 * k, 24 * k, 24 * k, 6 * k])
    x.fill()
    x.fillStyle = ground
    x.font = sans
    let letters = Math.round(Math.min(1, u / TYPED) * act.lines.join('').length)
    act.lines.forEach((words, i) => {
      if (letters <= 0) return
      const said = words.slice(0, letters)
      letters -= words.length
      x.fillText(said, 20 * k, 11 * k + line * (i + 0.73))
      if (u < TYPED && letters <= 0) x.fillRect(22 * k + x.measureText(said).width, 11 * k + line * (i + 0.1), 2.6 * k, line * 0.84) // the cursor
    })
    x.restore()
  }
  return { canvas, paint, begin(act, dpr) { act.live = stage(act.d, w - left, h, { dpr, lang }); act.live.step(act.warm || 0.02); return act } }
}

/** All of them in a row. It begins when the first one has just opened, and ends at the same point one round later */
export async function header(lang) {
  await prepare()
  const cast = HEADER.map(([id, warm, speed]) => ({ d: find(id), warm, speed }))
  const { canvas, paint, begin } = poster(lang, 1200, 600, cast)
  let now = begin({ ...cast[0] }, 1.25)
  let before = null
  let turn = 0
  await wait(300)
  now.live.step((OPENED - SENT) * now.speed)
  await record(canvas, Math.round(EACH * cast.length * FPS), i => {
    const t = OPENED + i / FPS
    const at = Math.floor(t / EACH)
    const u = t - at * EACH
    const next = cast[at % cast.length]
    if (u >= SENT && at > turn) {
      turn = at
      before = now
      now = begin({ ...next }, 1.25)
    }
    if (before && u >= OPENED) { before.live.end(); before = null }
    paint(at > turn ? next : now, before ?? now, u)
    now.live.step(now.speed / FPS)
    before?.live.step(before.speed / FPS)
  })
  now.live.end()
}

/** The picture that shows up when someone shares a link */
export async function card(lang) {
  await prepare()
  const act = { d: find(opening[0]), warm: 0 }
  const { canvas, paint, begin } = poster(lang, 1280, 640, [act])
  begin(act, 1.5)
  await wait(300)
  act.live.step(3.1)
  paint(act, act, EACH)
  await save(canvas)
  act.live.end()
}
