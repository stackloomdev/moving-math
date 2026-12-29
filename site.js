import { demos } from './demos/index.js'
import { sculpture, shapes } from './demos/sculpture.js'
import { sunflower } from './demos/sunflower.js'
import { messages, motion, play } from './lib/play.js'

const $ = (selector, root = document) => root.querySelector(selector)
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props)
  el.append(...children)
  return el
}
const formula = (el, source) => (source ? window.katex?.render(source, el, { throwOnError: false, strict: 'ignore' }) : el.replaceChildren())

/* ---- Languages ---- */
const language = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en')
/** Text is either a plain string or { en, zh } */
const say = text => (text && typeof text === 'object' ? text[language()] : text ?? '')
const labels = []
/** Run now, and again whenever the language changes */
const label = action => { labels.push(action); action() }

$('#language').onclick = () => {
  document.documentElement.lang = language() === 'zh' ? 'en' : 'zh-CN'
  try { localStorage.language = document.documentElement.lang } catch { /* private window: just don't remember */ }
  labels.forEach(action => action())
}
label(() => {
  document.title = say({ en: 'Moving Math', zh: '会动的数学' })
  messages.broken = say({ en: 'This device can’t draw this one', zh: '这台设备画不了这个动画' })
  $('#wall').ariaLabel = say({ en: 'All animations', zh: '全部动画' })
  $('.dots').ariaLabel = say({ en: 'Choose a shape', zh: '切换雕塑' })
  $('.close').ariaLabel = say({ en: 'Close', zh: '关闭' })
})

/* ---- Front page ---- */
{
  const hero = $('.hero')
  const dots = $('.dots')
  const floods = $('.floods')
  let now = null
  const name = () => { $('.now strong').textContent = now ? say(now.name) : '' }
  const run = play(sculpture, $('.sculpture'), {
    onShape(i) {
      now = shapes[i]
      const flood = make('i')
      flood.style.background = now.bg
      floods.append(flood)
      flood.offsetWidth // lay out once first, or the transition on the next line won't run
      flood.classList.add('open')
      while (floods.children.length > 3) floods.firstChild.remove()
      hero.style.setProperty('--title', now.title)
      hero.style.setProperty('--small', now.small)
      hero.style.setProperty('--bg', now.bg)
      name()
      formula($('.now .formula'), now.tex)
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

for (const d of demos) {
  d.view = make('div', { className: 'view', onclick: () => { location.hash = d.id } })
  d.run = play(d.scene, d.view, { ...d.options?.[language()], drag: false })
  const link = make('a', { href: `#${d.id}` })
  const line = make('p')
  const cap = make('div', { className: 'cap' }, make('h2', {}, link), line)
  const tile = make('article', { className: `tile ${d.size ?? ''}` }, d.view, cap)
  tile.style.setProperty('--bg', d.bg)
  tile.style.setProperty('--ink', d.ink)
  $('#wall').append(tile)
  let shown = language()
  label(() => {
    link.textContent = say(d.title)
    line.textContent = say(d.line)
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
    const show = v => { out.textContent = say(c.format(v)) }
    input.value = run.state[c.key] ?? c.start
    show(+input.value)
    if (c.live) input.follow = () => { // while the animation moves on its own, the slider goes along
      if (run.state[c.key] != null || c.live(run.state) == null) return
      input.value = c.live(run.state)
      show(+input.value)
    }
    input.oninput = () => { show(+input.value); run.set({ [c.key]: +input.value }) }
    return make('div', {}, make('label', { htmlFor: id }, say(c.label), out), input)
  },
  choice(c, { run }) {
    const row = make('div', { className: 'choices' })
    for (const [value, text] of c.options) {
      const b = make('button', { type: 'button', textContent: say(text) })
      b.setAttribute('aria-pressed', run.state[c.key] === value)
      b.onclick = () => {
        run.set({ [c.key]: value })
        for (const other of row.children) other.setAttribute('aria-pressed', other === b)
      }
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
  $('#player-title').textContent = say(d.title)
  $('.text', player).textContent = say(d.text)
  formula($('.formula', player), d.tex)
  $('.controls', player).replaceChildren(...(d.controls ?? []).map(c => controls[c.type](c, d)))
  $('.hint', player).textContent = say(d.hint)
  const at = demos.indexOf(d)
  for (const a of player.querySelectorAll('[data-go]')) {
    const other = demos[(at + +a.dataset.go + demos.length) % demos.length]
    const next = +a.dataset.go > 0
    a.href = `#${other.id}`
    a.textContent = next ? `${say(other.title)} →` : '←'
    a.ariaLabel = (next ? say({ en: 'Next: ', zh: '下一个：' }) : say({ en: 'Previous: ', zh: '上一个：' })) + say(other.title)
  }
  clearInterval(ticking)
  ticking = setInterval(() => {
    if (d.readout) $('.hint', player).textContent = `${say(d.hint)} ${d.readout(d.run.state)}`
    for (const input of player.querySelectorAll('input')) input.follow?.()
  }, 120)
}

/** Carry the running canvas into or out of the player, so nothing starts over */
function show(d) {
  if (d === current) return
  const before = current
  const from = before ? stage : d.view
  const to = d ? stage : before.view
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
      if (d.page) stage.replaceChildren(make('iframe', { src: say(d.page), title: say(d.title) }))
      else {
        d.run.drag(true)
        d.run.move(stage)
      }
    } else if (player.open) player.close()
    for (const other of demos) other.run.asleep = !!d && other !== d
    to.style.viewTransitionName = 'stage'
  }
  if (!document.startViewTransition || !motion.on || document.hidden) return change()
  from.style.viewTransitionName = 'stage'
  const transition = document.startViewTransition(change)
  transition.ready.catch(() => {}) // interrupted is fine, the picture has already changed
  transition.finished.finally(() => { to.style.viewTransitionName = '' })
}

const route = () => show(demos.find(d => `#${d.id}` === location.hash) ?? null)
addEventListener('hashchange', route)
const leave = () => { location.hash = 'all' } // nothing is called "all", so the page stays where it is
$('.close', player).onclick = leave
player.addEventListener('cancel', e => { e.preventDefault(); leave() })
player.addEventListener('keydown', e => {
  if (e.target.matches('input')) return
  if (e.key === 'ArrowRight') $('[data-go="1"]', player).click()
  if (e.key === 'ArrowLeft') $('[data-go="-1"]', player).click()
})
if (location.hash) route()

/* ---- Numbers you can drag inside the code ---- */
{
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
