// node seo/generate.mjs updates the files served directly by GitHub Pages.
// index.html and the two lesson files own their layout outside the generated sections.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, relative } from 'node:path/posix'
import { asked, credit, homes, opening, pathFor } from './paths.js'
import { topics } from './topics.mjs'

// As in test.mjs, the catalog imports modules that prepare canvas paths at load time.
globalThis.Path2D ??= class {}
const { demos } = await import('../demos/index.js')
for (const { id } of demos) if (!topics[id]) throw new Error(`Write the texts for "${id}" in seo/topics.mjs first`)

const root = new URL('../', import.meta.url)
const read = file => readFile(new URL(file, root), 'utf8')
const origin = 'https://' + (await read('CNAME')).trim() + '/'
const repo = 'https://github.com/stackloomdev/moving-math'
const check = process.argv.includes('--check')
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const other = lang => lang === 'en' ? 'zh' : 'en'
const local = (from, to) => {
  const dir = from.endsWith('/') ? from : dirname(from)
  const path = relative('/' + dir, '/' + to) || '.'
  return path + (!to || to.endsWith('/') ? '/' : '')
}

async function output(path, text) {
  const file = new URL(path, root)
  let previous
  try { previous = await read(path) } catch (e) { if (e.code !== 'ENOENT') throw e }
  if (previous === text) return
  if (check) throw new Error(`${path} is out of date. Run node seo/generate.mjs`)
  await mkdir(new URL('.', file), { recursive: true })
  await writeFile(file, text)
}

const website = {
  '@type': 'WebSite', '@id': origin + '#website', url: origin,
  name: 'Moving Math', alternateName: '会动的数学', inLanguage: ['en', 'zh-CN'], sameAs: repo,
}
const path = (d, lang) => d ? pathFor(d, lang) : homes[lang].path

function metadata(lang, d) {
  const home = homes[lang]
  const topic = d && topics[d.id][lang]
  const url = origin + path(d, lang)
  const title = topic ? topic.name + ' | Moving Math' : home.title
  const description = topic ? topic.description : home.description
  const schema = d ? {
    '@type': ['WebPage', 'LearningResource'], url, name: topic.heading ?? topic.name,
    description, inLanguage: home.lang, isPartOf: { '@id': website['@id'] },
    learningResourceType: lang === 'en' ? 'Interactive lesson' : '互动课程',
    teaches: topic.name, citation: topics[d.id].reference,
  } : {
    '@type': 'CollectionPage', url, name: title, description, inLanguage: home.lang,
    isPartOf: { '@id': website['@id'] },
    mainEntity: {
      '@type': 'ItemList', numberOfItems: demos.length,
      itemListElement: demos.map((item, i) => ({
        '@type': 'ListItem', position: i + 1, name: item.title[lang], url: origin + pathFor(item, lang),
      })),
    },
  }
  const data = { '@context': 'https://schema.org', '@graph': d ? [schema] : [website, schema] }
  return `<!-- metadata -->
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${origin + path(d, 'en')}">
<link rel="alternate" hreflang="zh-Hans" href="${origin + path(d, 'zh')}">
<link rel="alternate" hreflang="x-default" href="${origin + path(d, 'en')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Moving Math">
<meta property="og:locale" content="${home.locale}">
<meta property="og:locale:alternate" content="${homes[other(lang)].locale}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}media/${home.card}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="${escape(home.heading.join(lang === 'en' ? ' ' : ''))}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}
</script>
<!-- /metadata -->`
}

/** What an AI was told, as a speech bubble */
const bubble = (d, lang, full) => {
  const note = credit(d, lang)
  return `<p class="ask">${escape(asked(d, lang, full))}${note && ` <small>${escape(note)}</small>`}</p>`
}

/** Chinese lines may end anywhere, even in the middle of a word. The headlines are full of these ones, so keep them whole */
const whole = html => html.replace(/为什么|什么|怎么/g, '<span class="whole">$&</span>')

const template = await read('index.html')
const head = /<!-- metadata -->[\s\S]*?<!-- \/metadata -->/
function gallery(lang) {
  const tiles = demos.map(d => {
    const href = local(homes[lang].path, pathFor(d, lang))
    const name = escape(d.title[lang])
    return `  <article class="tile${d.size ? ' ' + d.size : ''}" data-demo="${d.id}" style="--bg:${d.bg};--ink:${d.ink}">
    <div class="view"></div>
    <div class="cap">${d.ask ? `\n      ${bubble(d, lang)}` : ''}
      <h2><a href="${href}" aria-label="${name} · ${escape(topics[d.id][lang].name)}" data-en="${escape(topics[d.id].en.name)}" data-zh="${escape(topics[d.id].zh.name)}">${name}</a></h2>
      <p>${escape(d.line[lang])}</p>
    </div>
  </article>`
  }).join('\n')
  const words = homes[lang].heading.map(s => `<span>${escape(s)}</span>`).join(lang === 'zh' ? '' : ' ')
  const [first, ...later] = opening.map(id => demos.find(d => d.id === id))
  const line = (d, now = '') => `      <p class="ask${now}">${escape(asked(d, lang))}</p>`
  let html = template.replace(head, () => metadata(lang))
    .replace(/<header class="intro"[^>]*>/, () => `<header class="intro" style="--bg:${first.bg};--ink:${first.ink}">`)
    .replace(/<h1>[\s\S]*?<\/h1>/, () => `<h1>${words}</h1>`)
    .replace(/<p class="more">[^<]*/, () => `<p class="more">${escape(homes[lang].more)}`)
    .replace(/<div class="asked">[\s\S]*?<\/div>/, () => `<div class="asked">\n${[line(first, ' now'), ...later.map(d => line(d))].join('\n')}\n    </div>`)
    .replace(/(<div class="wall">)[\s\S]*?\n  <\/div>(?=\s*<\/main>)/, (_, start) => `${start}\n${tiles}\n  </div>`)
  if (lang === 'zh') {
    html = html.replace('<html lang="en">', '<html lang="zh-CN">')
      .replace('id="language" href="zh/" hreflang="zh-Hans"', 'id="language" href="../" hreflang="en"')
      .replace(/(href|src)="(favicon\.ico|media\/|vendor\/|site\.|visits\.)/g, '$1="../$2')
  }
  return html
}

function links(d, lang) {
  const from = pathFor(d, lang)
  const zh = lang === 'zh'
  return `<a href="${local(from, pathFor(d, other(lang)))}" hreflang="${homes[other(lang)].hreflang}">${zh ? 'English' : '中文'}</a> · <a href="${local(from, homes[lang].path)}#wall">${zh ? '全部动画' : 'All animations'}</a>`
}

async function lesson(d, lang) {
  const file = d.page[lang]
  const t = topics[d.id][lang]
  const zh = lang === 'zh'
  // A genuine HTML version of the lesson until the interactive six steps mount.
  const text = `<div id="root"><main class="boot">
  <h1>${escape(t.heading)}</h1>
  <p>${escape(t.answer)}</p>
  <details>
    <summary>${zh ? '为什么 x² 在 x = 1 处的导数是 2？' : 'Why is the derivative of x² at x = 1 equal to 2?'}</summary>
    <p>${escape(t.experiment)}</p>
    <a href="${topics[d.id].reference}">OpenStax · Calculus</a>
  </details>
  <nav>${links(d, lang)}</nav>
</main></div>`
  return (await read(file)).replace(head, () => metadata(lang, d))
    .replace(/<div id="root">[\s\S]*?<\/main><\/div>/, () => text)
}

const assets = template.slice(template.indexOf('<link rel="icon"'), template.indexOf('</head>'))
const cross = template.match(/<button type="button" class="close">\s*(<svg.*<\/svg>)/)[1]
function standalone(d, lang) {
  const from = pathFor(d, lang)
  const prefix = local(from, '')
  const t = topics[d.id][lang]
  const zh = lang === 'zh'
  const index = demos.indexOf(d)
  const prev = demos[(index + demos.length - 1) % demos.length]
  const next = demos[(index + 1) % demos.length]
  const tex = d.id === 'sunflower' ? String.raw`\theta_n=n\alpha,\quad r_n\propto\sqrt{n+1/2}` : d.tex ?? ''
  return `<!DOCTYPE html>
<!-- Generated by seo/generate.mjs from seo/topics.mjs and demos/index.js. -->
<html lang="${homes[lang].lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${metadata(lang, d)}
${assets.replace(/href="(?!https:)/g, `href="${prefix}`)}<style>
.about h1 { font-size: clamp(30px, 2.9vw, 46px); line-height: 1.16; text-wrap: balance }
.about .whole { white-space: nowrap }
@media (max-width: 860px) { .about h1 { font-size: 27px } }
.about summary { cursor: pointer; font-weight: 700 }
.about details p, .about nav { margin: 10px 0 }
</style>
</head>
<body data-topic="${d.id}">
<dialog open id="player" aria-labelledby="player-title" style="--bg:${d.bg};--ink:${d.ink}">
  <div class="view">
    <noscript><img src="${prefix}media/${d.id}.avif" width="600" height="400" alt="${escape(t.description)}" style="position:absolute;width:100%;height:100%;object-fit:contain"></noscript>
  </div>
  <main class="about">
    ${d.ask ? bubble(d, lang, true) : ''}
    <h1 id="player-title">${whole(escape(t.name))}</h1>
    <p class="text">${escape(t.answer)}</p>
    <div class="formula" data-tex="${escape(tex)}">${escape(tex)}</div>
    <form class="controls"></form>
    <p class="hint">${escape(d.hint?.[lang] ?? '')}</p>
    <details>
      <summary>${zh ? '试一试' : 'Try it yourself'}</summary>
      <p>${escape(t.experiment)}</p>
      <a href="${topics[d.id].reference}">${zh ? '数学参考' : 'Math reference'}</a> · <a href="${repo}/blob/main/demos/${d.id}.js">${zh ? '源代码' : 'Source code'}</a>
    </details>
    <nav>${links(d, lang)}</nav>
    <div class="turn">
      <a data-go="-1" href="${local(from, pathFor(prev, lang))}" aria-label="${escape(prev.title[lang])}">←</a>
      <a data-go="1" href="${local(from, pathFor(next, lang))}">${escape(next.title[lang])} →</a>
    </div>
  </main>
  <a href="${local(from, homes[lang].path)}#wall" class="close" aria-label="${zh ? '关闭' : 'Close'}">${cross}</a>
</dialog>
<script defer src="${prefix}vendor/katex/katex.min.js"></script>
<script type="module" src="${prefix}site.js"></script>
<script defer src="${prefix}visits.js"></script>
</body>
</html>
`
}

const urls = []
const guide = ['# Moving Math · 会动的数学', '', '> Interactive math animations computed in the browser, in English and Simplified Chinese.']
for (const lang of ['en', 'zh']) {
  const home = homes[lang]
  urls.push(origin + home.path)
  guide.push('', '## ' + home.title, '', `- [${lang === 'en' ? 'All animations' : '全部动画'}](${origin + home.path})`)
  await output(home.path + 'index.html', gallery(lang))
  for (const d of demos) {
    const addr = pathFor(d, lang)
    const t = topics[d.id][lang]
    urls.push(origin + addr)
    guide.push(`- [${t.name}](${origin + addr}) — ${t.description}`)
    if (d.page) await output(d.page[lang], await lesson(d, lang))
    else await output(addr + 'index.html', standalone(d, lang))
  }
}
guide.push('', '## Make a new one', '', `- [The moving-math skill](${repo}/tree/main/skills/moving-math) — turns one sentence into a new interactive animation with a coding agent. Install it with \`npx skills add stackloomdev/moving-math\`. Tested with Claude and Codex, not yet with Gemini.`, '', '## Source', '', `- [Moving Math on GitHub](${repo})`, '')
await output('llms.txt', guide.join('\n'))
await output('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}sitemap.xml\n`)
await output('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`)
console.log(`${check ? 'Verified' : 'Updated'} ${urls.length} public URLs`)
