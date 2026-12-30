// node embed.mjs hopf   writes hopf.embed.js: the player and one ready-made demo in a single ordinary script.
// It works on any page, also one opened with a double click, where modules are not allowed. A path to a demo file works too.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { inline, read, unpackImports } from './pack.mjs'

const [what] = process.argv.slice(2)
if (!what) { console.log('node embed.mjs hopf | path/to/demo.js'); process.exit(1) }
const file = existsSync(what) ? what : new URL(`../demos/${what}.js`, import.meta.url)
if (!existsSync(file)) { console.error(`There is no demo called "${what}" in this skill. Get its file from https://github.com/stackloomdev/moving-math/tree/main/demos and pass the path`); process.exit(1) }
const name = basename(existsSync(what) ? what : `${what}.js`)
const demo = inline(unpackImports(readFileSync(file, 'utf8'), name), name)
const out = name.replace(/\.js$/, '.embed.js')
writeFileSync(out, `/* From https://github.com/stackloomdev/moving-math, MIT license, © 2026 stackloomdev */
(() => {
const player = ${inline(read('lib/play.js'), 'play.js').code}
const helpers = ${inline(read('lib/gl.js'), 'gl.js').code}
window.movingMath = { ...window.movingMath, ...player, ...${demo.code} }
})()
`)
console.log(`${resolve(out)}\nmovingMath.play(movingMath.${demo.names.find(n => n === name.replace('.js', '')) ?? demo.names[0]}, element, { drag: false })`)
