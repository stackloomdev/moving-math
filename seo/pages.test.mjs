// Run with node --test seo/pages.test.mjs. No browser or network access required.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { topics } from './topics.mjs'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const origin = 'https://' + read('CNAME').trim() + '/'
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
const pages = new Map(urls.map(url => {
  const path = url.slice(origin.length)
  return [url, read(path + (url.endsWith('/') ? 'index.html' : ''))]
}))

test('the checked-in search pages match the catalog and metadata', () => {
  execFileSync(process.execPath, ['seo/generate.mjs', '--check'], { cwd: root })
  assert.equal(pages.size, urls.length)
  assert.equal(pages.size, 2 * (Object.keys(topics).length + 1))
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + 'sitemap.xml'))
  const guide = read('llms.txt')
  for (const url of urls) assert.ok(guide.includes('](' + url + ')'), url)
})

const versions = html => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
  .map(([, lang, href]) => [lang, href])

test('homepage URLs define the initial language and link to the other language', () => {
  for (const [path, lang, alternate] of [['', 'en', 'zh-Hans'], ['zh/', 'zh-CN', 'en']]) {
    const url = origin + path
    const html = pages.get(url)
    assert.ok(html.includes(`<html lang="${lang}">`))
    assert.doesNotMatch(html.split('</head>')[0], /navigator\.language|localStorage\.language/)
    const [, href, target] = html.match(/id="language" href="([^"]+)" hreflang="([^"]+)"/)
    assert.equal(target, alternate)
    assert.equal(new URL(href, url).href, Object.fromEntries(versions(html))[alternate])
  }
})

test('each canonical page names itself, its translations and its actual teaching content', () => {
  const titles = new Set(), descriptions = new Set()
  for (const [url, html] of pages) {
    assert.ok(url.startsWith(origin) && !/[?#]/.test(url), url)
    const tag = pattern => {
      const matches = [...html.matchAll(pattern)]
      assert.equal(matches.length, 1, url)
      return matches[0][1]
    }
    assert.equal(tag(/<link rel="canonical" href="([^"]+)"/g), url)
    assert.equal(tag(/<meta property="og:url" content="([^"]+)"/g), url)
    titles.add(tag(/<title>([^<]+)<\/title>/g))
    descriptions.add(tag(/<meta name="description" content="([^"]+)"/g))
    const lang = tag(/<html lang="([^"]+)"/g)
    const siblings = versions(html)
    assert.deepEqual(siblings.map(([key]) => key), ['en', 'zh-Hans', 'x-default'])
    assert.equal(Object.fromEntries(siblings)[lang === 'en' ? 'en' : 'zh-Hans'], url)
    for (const [, href] of siblings) {
      assert.ok(pages.has(href), href)
      assert.deepEqual(versions(pages.get(href)), siblings, href)
    }
    const graph = JSON.parse(tag(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))['@graph']
    const page = graph.at(-1)
    assert.equal(page.url, url)
    assert.equal(page.inLanguage, lang)
    const h1 = tag(/<h1[^>]*>([\s\S]*?)<\/h1>/g)
    if (page.mainEntity) {
      const links = [...html.matchAll(/<h2><a href="([^"]+)"/g)].map(m => new URL(m[1], url).href)
      assert.equal(links.length, Object.keys(topics).length)
      assert.deepEqual(links, page.mainEntity.itemListElement.map(item => item.url))
    } else {
      assert.ok(page['@type'].includes('LearningResource'))
      assert.equal(h1.replace(/<[^>]+>/g, ''), page.name)
      assert.ok(html.includes(page.citation))
    }
  }
  assert.equal(titles.size, pages.size)
  assert.equal(descriptions.size, pages.size)
})

test('every lesson is reachable by ordinary HTML links without the sitemap', () => {
  const reached = new Set([origin])
  for (const url of reached) {
    for (const [, href] of pages.get(url).matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const next = new URL(href, url)
      if (next.origin !== new URL(origin).origin) continue
      next.hash = ''
      assert.ok(pages.has(next.href), `${url} → ${href}`)
      reached.add(next.href)
    }
  }
  assert.equal(reached.size, pages.size)
})

test('every page counts visits and none waits for Google Fonts', () => {
  for (const [url, html] of pages) {
    const [, counter] = html.match(/<script defer src="([^"]*visits\.js)"><\/script>/) ?? []
    assert.equal(counter && new URL(counter, url).href, origin + 'visits.js', url)
    const [fonts] = html.match(/<link [^>]*fonts\.googleapis\.com\/css[^>]*>/)
    assert.match(fonts, /media="print" onload="this\.media='all'"/, url)
  }
})
