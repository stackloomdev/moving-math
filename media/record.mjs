// Records the moving pictures for the README and the still ones for link previews. Needs Chrome, and ffmpeg with SVT-AV1.
//   node media/record.mjs lissajous          a seamless loop of one animation, as media/lissajous.avif
//   node media/record.mjs sheet lissajous    one picture per second, to choose the best part of it for LOOPS in recorder.js
//   node media/record.mjs header cards       the first picture of the README, and the link previews
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findChrome, open, sleep } from '../skills/moving-math/scripts/browser.mjs'

const root = new URL('../', import.meta.url)
const types = { '.js': 'text/javascript', '.css': 'text/css' }
const PAGE = `<!DOCTYPE html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Noto+Sans+SC:wght@400;700&family=Noto+Serif+SC:wght@900&family=Source+Sans+3:wght@400;700&display=swap">
<script type="module">window.recorder = await import('/media/recorder.js')</script>`

/** What to run in the page, and where ffmpeg puts it */
const jobs = []
const wishes = process.argv.slice(2)
for (let i = 0; i < wishes.length; i++) {
  const wish = wishes[i]
  if (wish === 'sheet') jobs.push({ run: `sheet('${wishes[++i]}')`, file: `${wishes[i]}.sheet.png` })
  else if (wish === 'header') for (const [lang, name] of [['en', 'hero'], ['zh', 'hero-zh']]) jobs.push({ run: `header('${lang}')`, file: `${name}.avif`, crf: 48 })
  else if (wish === 'cards') for (const [lang, name] of [['en', 'social'], ['zh', 'social-zh']]) jobs.push({ run: `card('${lang}')`, file: `${name}.jpg` })
  else jobs.push({ run: `loop('${wish}')`, file: `${wish}.avif`, crf: `quality('${wish}')` })
}
if (!jobs.length) { console.log('node media/record.mjs name-of-an-animation | sheet name | header | cards'); process.exit(1) }

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (req.method === 'POST') {
    const { stdin } = jobs[url.searchParams.get('job')].film
    for await (const part of req) if (!stdin.write(part)) await once(stdin, 'drain')
    return res.end()
  }
  if (url.pathname === '/') return res.setHeader('content-type', 'text/html').end(PAGE)
  try { res.setHeader('content-type', types[extname(url.pathname)] ?? 'application/octet-stream').end(await readFile(new URL('.' + normalize(url.pathname), root))) } catch { res.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await once(server, 'listening')

const film = ({ file, crf }) => spawn('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '20', '-c:v', 'png', '-i', '-',
  ...(file.endsWith('.avif')
    ? ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libsvtav1', '-crf', `${crf}`, '-preset', '4', '-g', '400', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-colorspace', 'bt709', '-svtav1-params', 'tune=0:lp=2', '-loop', '0']
    : ['-frames:v', '1', '-q:v', '4']),
  fileURLToPath(new URL(file, import.meta.url)),
], { stdio: ['pipe', 'inherit', 'inherit'], env: { ...process.env, SVT_LOG: '1' } })

const browser = await open(findChrome())
const queue = jobs.keys()
await Promise.all(Array.from({ length: 3 }, async () => { // three at a time
  for (const i of queue) {
    const job = jobs[i]
    const { send, run } = await browser.tab()
    await send('Page.enable')
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?job=${i}` })
    while (!(await run('!!window.recorder').catch(() => false))) await sleep(100)
    if (typeof job.crf === 'string') job.crf = await run(`recorder.${job.crf}`)
    job.film = film(job)
    await run(`recorder.${job.run}`)
    job.film.stdin.end()
    const [code] = await once(job.film, 'close')
    console.log(code ? `ffmpeg could not write media/${job.file}` : `media/${job.file}`)
    if (code) process.exitCode = 1
    await send('Page.close').catch(() => {})
  }
}))
await browser.close()
server.close()
