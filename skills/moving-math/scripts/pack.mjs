// node pack.mjs birthday.js   turns one scene file into birthday.html, a page that opens with a double click
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const kit = new URL('../', import.meta.url)
export const read = path => readFileSync(new URL(path, kit), 'utf8')
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const first = text => (text && typeof text === 'object' ? Object.values(text)[0] : text ?? '')

/** Module source → an expression that gives back what the module exports, so that everything fits in one script */
export function inline(source, name) {
  if (/^export\s*(\{|default|\*)/m.test(source)) throw new Error(`${name}: write "export" in front of each const or function instead of in a list`)
  const names = [...source.matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)/gm)].map(m => m[1])
  const body = source.replace(/^export\s+/gm, '').replaceAll('</script', '<\\/script').trim()
  return { names, code: `(() => {\n${body}\nreturn { ${names.join(', ')} }\n})()` }
}

/** The scene may use the drawing helpers. Everything else has to be in the file, or it would be missing on the page */
export function unpackImports(source, name) {
  return source.replace(/^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?[ \t]*$/gm, (_, what, from) => {
    if (basename(from) !== 'gl.js' || !what.startsWith('{')) throw new Error(`${name}: only "import { … } from '../lib/gl.js'" works here, not "${from}". Put the rest in the file itself`)
    return `const ${what.replace(/\s+as\s+/g, ': ')} = helpers`
  })
}

/** Run the scene file here in Node just far enough to read what it says about its page */
async function describe(source) {
  globalThis.Path2D ??= class {}
  const gl = new URL('lib/gl.js', kit).href
  const code = source.replace(/(from\s+['"])[^'"]*gl\.js(['"])/g, `$1${gl}$2`)
  try { return await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64')) } catch (error) {
    if (/document|window/.test(error.message)) throw new Error('Make canvases and read the window inside create(), not at the top of the file')
    throw new Error(`The scene file does not run: ${error.message}`)
  }
}

/** sketch: only the picture matters, so title and text may be missing */
export async function pack(file, out = file.replace(/\.m?js$/, '') + '.html', { sketch = false } = {}) {
  const name = basename(file)
  const source = readFileSync(file, 'utf8')
  const scene = inline(unpackImports(source, name), name)
  for (const need of ['scene', 'page']) if (!scene.names.includes(need)) throw new Error(`${name} has to export "${need}"`)
  const { page: given } = await describe(source)
  const page = sketch ? { title: name, text: ' ', ...given } : given
  for (const need of ['title', 'text', 'bg', 'ink']) if (!page[need]) throw new Error(`${name}: page.${need} is missing`)

  const languages = typeof page.title === 'object' ? Object.keys(page.title) : []
  const lang = page.lang ?? languages[0] ?? (/[\u4e00-\u9fff]/.test(page.title) ? 'zh' : 'en')
  let formula = ''
  if (page.tex) {
    const katex = { exports: {} }
    new Function('module', 'exports', read('page/katex.min.js'))(katex, katex.exports)
    try { formula = katex.exports.renderToString(page.tex, { output: 'mathml', throwOnError: true }) } catch (error) { throw new Error(`${name}: page.tex is not valid TeX. ${error.message}`) }
  }
  const parts = {
    lang: lang === 'zh' ? 'zh-CN' : lang,
    title: escape(first(page.title).replaceAll('\n', '')), line: escape(first(page.line ?? page.text)), bg: page.bg, ink: page.ink, formula,
    credit: page.credit === false ? '' : '<a href="https://moving-math.pjstack.dev/">Moving Math</a>',
    player: `const player = ${inline(read('lib/play.js'), 'play.js').code}`,
    helpers: `const helpers = ${inline(read('lib/gl.js'), 'gl.js').code}`,
    scene: `const { ${scene.names.filter(n => ['scene', 'page', 'facts'].includes(n)).join(', ')} } = ${scene.code}`,
  }
  writeFileSync(out, read('page/page.html').replace(/\{\{(\w+)\}\}/g, (_, key) => parts[key]))
  return { out: resolve(out), page }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file, out] = process.argv.slice(2)
  if (!file) { console.log('node pack.mjs scene.js [page.html]'); process.exit(1) }
  try { console.log((await pack(file, out)).out) } catch (error) { console.error(error.message); process.exit(1) }
}
