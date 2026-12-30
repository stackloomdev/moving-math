import { demos } from './demos/index.js'
import { sculpture, shapes } from './demos/sculpture.js'
import { sunflower } from './demos/sunflower.js'
import { messages, motion, play } from './lib/play.js'
import { asked, credit, homes, opening, pathFor } from './seo/paths.js'

const topic = document.body.dataset.topic
const siteURL = path => new URL(path || '.', import.meta.url)
const plainClick = e => !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey
const $ = (selector, root = document) => root.querySelector(selector)
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props)
  el.append(...children)
  return el
}
const formula = (el, source) => (source ? window.katex?.render(source, el, { throwOnError: false, strict: 'ignore' }) : el.replaceChildren())

/** The lettering comes from Google Fonts. Drawings made of letters wait for it, but not for long: it may never arrive */
const lettering = new Promise(done => {
  const fonts = $('#fonts')
  if (fonts?.media !== 'print') return done()
  fonts.addEventListener('load', done)
  setTimeout(done, 2000)
})

/* ---- Languages ---- */
const language = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en')
/** Text is either a plain string or { en, zh } */
const say = text => (text && typeof text === 'object' ? text[language()] : text ?? '')
/** Put what an AI was told into its speech bubble */
const quote = (bubble, d, full) => {
  const note = credit(d, language())
  bubble.replaceChildren(asked(d, language(), full), note && ' ', note && make('small', {}, note))
}
const labels = []
/** Run now, and again whenever the language changes */
const label = action => { labels.push(action); action() }

if (!topic) {
  const toggle = $('#language')
  toggle.onclick = e => {
    if (!plainClick(e)) return
    e.preventDefault()
    // Only an explicit language switch changes the URL. Keep the scenes and fragment.
    history.replaceState(history.state, '', toggle.pathname + location.search + location.hash)
    syncHomeLanguage()
  }
  toggle.onkeydown = e => {
    if (e.key === ' ') { e.preventDefault(); if (!e.repeat) toggle.click() }
  }
  addEventListener('popstate', syncHomeLanguage)
}

// Each HTML document already has the correct language and metadata on first load.
function syncHomeLanguage() {
  const path = location.pathname.replace(/\/index\.html$/, '/')
  const home = path === siteURL(homes.zh.path).pathname ? homes.zh : homes.en
  if (document.documentElement.lang === home.lang) return
  document.documentElement.lang = home.lang
  const other = home === homes.zh ? homes.en : homes.zh
  const canonical = $(`link[hreflang="${home.hreflang}"]`).href
  $('h1').replaceChildren(...home.heading.flatMap(line => [make('span', {}, line), language() === 'en' ? ' ' : '']))
  $('.more').textContent = home.more
  $('#language').href = siteURL(other.path)
  $('#language').hreflang = other.hreflang
  document.title = home.title
  $('meta[name=description]').content = home.description
  $('link[rel=canonical]').href = canonical
  $('meta[property="og:title"]').content = home.title
  $('meta[property="og:description"]').content = home.description
  $('meta[property="og:url"]').content = canonical
  $('meta[property="og:image"]').content = new URL(`media/${home.card}`, $('link[hreflang=en]').href).href
  $('meta[property="og:locale"]').content = home.locale
  $('meta[property="og:locale:alternate"]').content = other.locale
  const schema = $('script[type="application/ld+json"]')
  const data = JSON.parse(schema.textContent)
  const collection = data['@graph'].find(node => node['@type'] === 'CollectionPage')
  if (collection.inLanguage !== home.lang) {
    Object.assign(collection, { name: home.title, description: home.description, inLanguage: home.lang, url: canonical })
    collection.mainEntity.itemListElement = demos.map((d, i) => ({
      '@type': 'ListItem', position: i + 1, name: say(d.title),
      url: new URL(pathFor(d, language()), data['@graph'][0].url).href,
    }))
    collection.mainEntity.numberOfItems = demos.length
    schema.textContent = JSON.stringify(data)
  }
  labels.forEach(action => action())
}

label(() => {
  messages.broken = say({ en: 'This device can’t draw this one', zh: '这台设备画不了这个动画' })
  if (topic) return
  $('#wall').ariaLabel = say({ en: 'All animations', zh: '全部动画' })
  $('.intro .dots').ariaLabel = say({ en: 'Choose an example', zh: '切换例子' })
  $('.hero .dots').ariaLabel = say({ en: 'Choose a shape', zh: '切换雕塑' })
  $('.close').ariaLabel = say({ en: 'Close', zh: '关闭' })
})

/* ---- First screen: a sentence gets typed, and turns into the animation it led to ---- */
const wait = ms => new Promise(done => setTimeout(done, ms))
/** Let a color spread over everything that lies in this element */
function flood(floods, color) {
  const drop = make('i')
  drop.style.background = color
  floods.append(drop)
  drop.offsetWidth // lay out once first, or the transition on the next line won't run
  drop.classList.add('open')
  while (floods.children.length > 3) floods.firstChild.remove()
}
/** Write into a bubble letter by letter, unless something else gets written there in the meantime */
async function type(bubble, words) {
  const text = [...words]
  const done = new Text()
  const rest = make('span', { className: 'rest' }) // invisible, but it keeps every line where it will be
  bubble.replaceChildren(done, rest)
  for (let n = 0; n <= text.length && rest.isConnected; n++) {
    done.data = text.slice(0, n).join('')
    rest.textContent = text.slice(n).join('')
    await wait(Math.min(60, 1500 / text.length))
  }
}

let front = null // the animation on the first screen: { d, el, run }
if (!topic) {
  const STAY = 10 // seconds until the next sentence
  const intro = $('.intro')
  const place = $('.stage', intro)
  const dots = $('.dots', intro)
  const cast = opening.map(id => demos.find(d => d.id === id))
  const bubbles = [...$('.asked', intro).children]
  const peek = make('a', { className: 'peek' })
  const acts = []
  let left = STAY
  let turn = 0
  intro.style.background = cast[0].bg // from here on, --bg belongs to the flood on top
  place.append(peek)

  const words = () => {
    bubbles.forEach((b, i) => { b.textContent = asked(cast[i], language()) })
    if (front) peek.textContent = `${say(front.d.title)} ↗`
  }
  label(words)
  label(() => { if (front?.d.options) front.run.set(front.d.options[language()]) }) // the words on the stage as well

  async function go(i) {
    const mine = ++turn
    const d = cast[i]
    const typed = motion.on && front
    left = STAY
    words()
    bubbles.forEach((b, k) => { b.className = k === i ? 'ask now' : 'ask' })
    ;[...dots.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    if (typed) await type(bubbles[i], asked(d, language()))
    if (mine !== turn) return
    // The new one warms up under the old one, so that nothing stutters once it comes out
    const el = make('div', { className: d.fade ? 'act fade' : 'act' })
    el.style.setProperty('--ground', d.bg)
    place.append(el)
    const run = play(d.scene, el, { ...d.options?.[language()], ready: lettering })
    run.canvas.style.touchAction = 'pan-y' // sideways turns it, up and down still scrolls the page
    const act = { d, el, run }
    if (typed) await wait(400)
    if (mine !== turn) { run.stop(); return el.remove() }
    acts.push(act)
    front = act
    left = STAY
    words()
    bubbles[i].classList.add('sent')
    const box = intro.getBoundingClientRect()
    const from = bubbles[i].getBoundingClientRect()
    const [x, y] = [from.left + from.width / 2 - box.left, from.top + from.height / 2 - box.top]
    for (const [area, dx, dy] of [[$('.floods', intro), 0, 0], [el, place.offsetLeft, place.offsetTop]]) {
      area.style.setProperty('--x', `${x - dx}px`)
      area.style.setProperty('--y', `${y - dy}px`)
      area.style.setProperty('--r', `${Math.hypot(box.width, box.height)}px`)
    }
    flood($('.floods', intro), d.bg)
    el.classList.add('rise')
    el.offsetWidth
    el.classList.add('open')
    intro.style.setProperty('--bg', d.bg)
    intro.style.setProperty('--ink', d.ink)
    peek.href = `#${d.id}`
    await wait(1400)
    if (!acts.includes(act)) return
    while (acts[0] !== act) {
      const old = acts.shift()
      old.run.stop()
      old.el.remove()
    }
    el.classList.remove('rise', 'open')
  }

  cast.forEach((d, i) => {
    const b = make('button', { type: 'button', async onclick() { await go(i); left = Infinity } }) // chosen by hand: it may stay
    label(() => { b.title = b.ariaLabel = say(d.title) })
    dots.append(b)
  })
  go(0)
  setInterval(() => {
    const { pointer } = front.run
    if (document.hidden || !motion.on || player.open || pointer.over || pointer.down || scrollY > intro.offsetHeight / 2) left = Math.max(left, 5)
    else if (--left <= 0) go((cast.indexOf(front.d) + 1) % cast.length)
  }, 1000)
}

/* ---- Let AI make one ---- */
if (!topic) {
  const copy = $('.install button')
  const code = $('.install code')
  let copied = false
  const name = () => { copy.textContent = say(copied ? { en: 'Copied', zh: '已复制' } : { en: 'Copy', zh: '复制' }) }
  label(name)
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(code.textContent) } catch { return getSelection().selectAllChildren(code) }
    copied = true
    name()
    await wait(1800)
    copied = false
    name()
  }

  // Things nobody has asked for yet, to get people thinking
  const wishes = [
    { en: 'why do traffic jams appear out of nowhere?', zh: '没出车祸，路上为什么也会堵？' },
    { en: 'why is every flat map of the world wrong?', zh: '世界地图为什么总也画不准？' },
    { en: 'how do fireflies learn to flash together?', zh: '萤火虫怎么会一起闪？' },
    { en: 'what does the central limit theorem look like?', zh: '中心极限定理长什么样？' },
    { en: 'how does a computer learn to read digits?', zh: '电脑是怎么学会认数字的？' },
  ]
  const line = $('.wish p')
  let at = 0
  let seen = false
  label(() => { line.textContent = say(wishes[at]) })
  new IntersectionObserver(changes => { seen = changes.pop().isIntersecting }).observe(line)
  setInterval(() => {
    if (!seen || !motion.on || document.hidden || player.open) return
    at = (at + 1) % wishes.length
    type(line, say(wishes[at]))
  }, 5200)
}

/* ---- The end of the page: the sculpture ---- */
let statue = null
if (!topic) {
  const hero = $('.hero')
  const dots = $('.dots', hero)
  let now = null
  const name = () => { $('.now strong', hero).textContent = now ? say(now.name) : '' }
  const run = statue = play(sculpture, $('.sculpture'), {
    onShape(i) {
      now = shapes[i]
      flood($('.floods', hero), now.bg)
      hero.style.setProperty('--title', now.title)
      hero.style.setProperty('--small', now.small)
      hero.style.setProperty('--bg', now.bg)
      name()
      formula($('.now .formula', hero), now.tex)
      ;[...dots.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    },
  })
  run.canvas.style.touchAction = 'pan-y' // sideways turns the sculpture, up and down still scrolls the page
  shapes.forEach((s, i) => {
    const b = make('button', { type: 'button', onclick: () => run.call('go', i) })
    label(() => { b.title = b.ariaLabel = say(s.name) })
    dots.append(b)
  })
  label(name)
  const button = $('#motion')
  button.hidden = motion.on
  button.onclick = () => { motion.on = true; button.hidden = true }
}

/* ---- The wall ---- */
const later = (action, wait = 350) => {
  let timer
  return () => { clearTimeout(timer); timer = setTimeout(action, wait) }
}

function mountTile(d) {
  // Enhance the permanent links in the HTML. A new tab or a no-JS visit opens the lesson.
  let tile = $(`#wall [data-demo="${CSS.escape(d.id)}"]`)
  // Keep new demos playable in development before their static pages are generated.
  if (!tile) {
    const caption = make('div', { className: 'cap' }, d.ask ? make('p', { className: 'ask' }) : '', make('h2', {}, make('a')), make('p'))
    tile = make('article', {}, make('div', { className: 'view' }), caption)
    $('.wall').append(tile)
  }
  tile.className = `tile ${d.size ?? ''}`
  tile.style.setProperty('--bg', d.bg)
  tile.style.setProperty('--ink', d.ink)
  const cap = $('.cap', tile)
  const link = $('a', cap)
  const line = $('h2 + p', cap)
  d.view = $('.view', tile)
  d.view.onclick = () => { location.hash = d.id }
  link.onclick = e => {
    if (!plainClick(e)) return
    e.preventDefault()
    location.hash = d.id
  }
  d.run = play(d.scene, d.view, { ...d.options?.[language()], ready: lettering, drag: false })
  let shown = language()
  label(() => {
    const name = link.dataset[language()]
    link.href = name ? siteURL(pathFor(d, language())) : `#${d.id}`
    link.textContent = say(d.title)
    link.ariaLabel = name ? say(d.title) + ' · ' + name : say(d.title)
    line.textContent = say(d.line)
    if (d.ask) quote($('.ask', cap), d)
    d.run.canvas.ariaLabel = link.ariaLabel
    if (d.options && !d.edited && shown !== language()) d.run.set(d.options[language()])
    shown = language()
  })

  if (d.id === 'fourier') { // write your name right on the wall, without opening anything
    const input = make('input', { type: 'text', id: 'name', maxLength: 12, autocomplete: 'off' })
    label(() => { input.placeholder = input.ariaLabel = say({ en: 'Type your name', zh: '输入你的名字' }) })
    input.oninput = later(() => write(d, { words: [input.value.trim()] }))
    cap.append(make('form', { onsubmit: e => e.preventDefault() }, input))
  }
}
if (!topic) demos.forEach(mountTile)

function write(d, patch) {
  if (!patch.words[0]) return
  d.edited = true
  d.run.set(patch)
}

/* ---- Full-screen player ---- */
const player = $('#player')
const stage = $('.view', player)
let current = null
let ticking = 0

const controls = {
  text(c, d) {
    const input = make('input', { type: 'text', id: 'write', maxLength: c.max, placeholder: say(c.placeholder), autocomplete: 'off', value: d.edited ? d.run.state.words[0] : '' })
    input.oninput = later(() => write(d, c.apply(input.value.trim())))
    return make('div', {}, make('label', { textContent: say(c.label), htmlFor: 'write' }), input)
  },
  range(c, { run }) {
    const id = `set-${c.key}`
    const out = make('output')
    const input = make('input', { type: 'range', id, min: c.min, max: c.max, step: c.step })
    const show = v => { out.textContent = say(c.format(v, run.state)) }
    input.value = run.state[c.key] ?? c.start
    show(+input.value)
    input.follow = () => { // the slider goes along when a drag, another control or the autopilot changes the value
      const now = run.state[c.key] ?? c.live?.(run.state)
      if (now == null) return
      input.value = now
      show(+input.value)
    }
    input.oninput = () => { show(+input.value); run.set({ [c.key]: +input.value }) }
    return make('div', {}, make('label', { htmlFor: id }, say(c.label), out), input)
  },
  choice(c, { run }) {
    const row = make('div', { className: 'choices' })
    for (const [value, text] of c.options) {
      const b = make('button', { type: 'button', textContent: say(text) })
      b.follow = () => b.setAttribute('aria-pressed', run.state[c.key] === value)
      b.follow()
      b.onclick = () => { run.set({ [c.key]: value }); for (const other of row.children) other.follow() }
      row.append(b)
    }
    return make('fieldset', {}, make('legend', { textContent: say(c.label) }), row)
  },
  action(c, d) {
    return make('button', { type: 'button', textContent: say(c.label), onclick() {
      if (c.call) d.run.call(c.call)
      if (c.apply) { d.run.set(c.apply); fill(d) }
    } })
  },
}

function fill(d) {
  player.style.setProperty('--bg', d.bg)
  player.style.setProperty('--ink', d.ink)
  player.classList.toggle('solo', !!d.page)
  stage.classList.toggle('fade', !!d.fade)
  if (!topic) {
    const ask = $('.ask', player)
    ask.hidden = !d.ask
    if (d.ask) quote(ask, d, true)
    $('#player-title').textContent = say(d.title)
    $('.text', player).textContent = say(d.text)
  }
  const equation = $('.formula', player)
  formula(equation, equation.dataset.tex ?? d.tex)
  $('.controls', player).replaceChildren(...(d.controls ?? []).map(c => controls[c.type](c, d)))
  $('.hint', player).textContent = say(d.hint)
  const at = demos.indexOf(d)
  for (const a of player.querySelectorAll('[data-go]')) {
    const other = demos[(at + +a.dataset.go + demos.length) % demos.length]
    const next = +a.dataset.go > 0
    a.href = topic ? siteURL(pathFor(other, language())) : `#${other.id}`
    a.textContent = next ? `${say(other.title)} →` : '←'
    a.ariaLabel = (next ? say({ en: 'Next: ', zh: '下一个：' }) : say({ en: 'Previous: ', zh: '上一个：' })) + say(other.title)
  }
  clearInterval(ticking)
  ticking = setInterval(() => {
    if (d.readout) $('.hint', player).textContent = `${say(d.hint)} ${say(d.readout(d.run.state))}`
    for (const control of player.querySelectorAll('input, button')) control.follow?.()
  }, 120)
}

/** Where an animation comes from when it opens: the first screen if it is on show there, or else its place on the wall */
const seat = d => (front?.d === d && scrollY < innerHeight / 2 ? front.el : d.view)

/** Carry the running canvas into or out of the player, so nothing starts over */
function show(d) {
  if (d === current) return
  const before = current
  const from = before ? stage : seat(d)
  const to = d ? stage : seat(before)
  const change = () => {
    from.style.viewTransitionName = ''
    if (before) {
      before.run.drag(false)
      stage.replaceChildren()
      before.run.move(before.view)
    }
    current = d
    if (d) {
      fill(d)
      if (!player.open) player.showModal()
      if (d.page) stage.replaceChildren(make('iframe', { src: siteURL(pathFor(d, language())), title: say(d.title) }))
      else {
        d.run.drag(true)
        d.run.move(stage)
      }
    } else if (player.open) player.close()
    for (const other of demos) other.run.asleep = !!d && other !== d
    statue.asleep = front.run.asleep = !!d
    to.style.viewTransitionName = 'stage'
  }
  if (!document.startViewTransition || !motion.on || document.hidden) return change()
  from.style.viewTransitionName = 'stage'
  const transition = document.startViewTransition(change)
  transition.ready.catch(() => {}) // interrupted is fine, the picture has already changed
  transition.finished.finally(() => { to.style.viewTransitionName = '' })
}

const route = () => show(demos.find(d => `#${d.id}` === location.hash) ?? null)
const leave = () => { location.hash = 'all' } // nothing is called "all", so the page stays where it is
if (topic) {
  const d = demos.find(d => d.id === topic)
  d.run = play(d.scene, stage, { ...d.options?.[language()], ready: lettering })
  d.run.canvas.setAttribute('aria-labelledby', 'player-title')
  fill(d)
} else {
  addEventListener('hashchange', route)
  $('.close', player).onclick = leave
  player.addEventListener('cancel', e => { e.preventDefault(); leave() })
  if (location.hash) route()
}
const keys = topic ? document : player
keys.addEventListener('keydown', e => {
  if (topic && e.key === 'Escape') $('.close', player).click()
  if (e.target.matches('input')) return
  if (e.key === 'ArrowRight') $('[data-go="1"]', player).click()
  if (e.key === 'ArrowLeft') $('[data-go="-1"]', player).click()
})

/* ---- Numbers you can drag inside the code ---- */
if (!topic) {
  const values = {}
  const spans = [...document.querySelectorAll('[data-scrub]')]
  for (const el of spans) values[el.dataset.scrub] = +el.textContent
  const flower = play(sunflower, $('#flower'), { ...values, label: false, ground: '#ffdc4a', drag: false })
  for (const el of spans) {
    const { scrub: key, min, max, step, digits } = el.dataset
    const put = v => {
      values[key] = Math.min(+max, Math.max(+min, v))
      el.textContent = values[key].toFixed(+digits)
      el.setAttribute('aria-valuenow', el.textContent)
      flower.set({ [key]: values[key] })
    }
    Object.assign(el, { tabIndex: 0, role: 'slider', ariaLabel: key, ariaValueMin: min, ariaValueMax: max })
    let from = null
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); from = { x: e.clientX, v: values[key] } }
    el.onpointermove = e => { if (from) put(from.v + Math.round((e.clientX - from.x) / 3) * +step) }
    el.onpointerup = el.onpointercancel = () => { from = null }
    el.onkeydown = e => {
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
      if (way) { e.preventDefault(); put(values[key] + way * +step) }
    }
    put(values[key])
  }
}
