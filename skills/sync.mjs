// node skills/sync.mjs  copies the player, the example demos and KaTeX into the skill, which has to work on its own once installed
import { copyFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const from = new URL('../', import.meta.url)
const to = new URL('./moving-math/', import.meta.url)
export const copies = {
  'lib/play.js': 'lib/play.js',
  'lib/gl.js': 'lib/gl.js',
  'demos/sunflower.js': 'demos/sunflower.js',
  'demos/pendulum.js': 'demos/pendulum.js',
  'demos/complex.js': 'demos/complex.js',
  'demos/hopf.js': 'demos/hopf.js',
  'vendor/katex/katex.min.js': 'page/katex.min.js',
  'vendor/katex/LICENSE.txt': 'page/katex-LICENSE.txt',
  LICENSE: 'LICENSE',
}

/** Copies that no longer match the original */
export const stale = () => Object.entries(copies).filter(([a, b]) => {
  try { return !readFileSync(new URL(a, from)).equals(readFileSync(new URL(b, to))) } catch { return true }
}).map(([, b]) => b)

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const changed = stale()
  for (const [a, b] of Object.entries(copies)) copyFileSync(new URL(a, from), new URL(b, to))
  console.log(changed.length ? `Updated ${changed.join(', ')}` : 'Everything was up to date')
}
