// Finds a Chrome, Chromium or Edge on this computer and talks to it. Nothing has to be installed for it
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

export const sleep = ms => new Promise(r => setTimeout(r, ms))

export function findChrome() {
  const playwright = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
    .flatMap(dir => readdirSync(dir).filter(d => /^chromium-\d/.test(d)).flatMap(d => ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-linux/chrome', 'chrome-linux64/chrome'].map(p => join(dir, d, p))))
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
    .flatMap(dir => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(p => join(dir, p)))
  const mac = ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`)
  const linux = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']
    .map(n => (process.platform === 'linux' ? spawnSync('which', [n], { encoding: 'utf8' }).stdout?.trim() : '')).filter(Boolean)
  return [process.env.CHROME_PATH, ...mac, ...windows, ...linux, ...playwright].find(p => p && existsSync(p))
}

/** Start it out of sight, with a profile of its own that is thrown away afterwards */
export async function open(program) {
  const home = mkdtempSync(join(tmpdir(), 'moving-math-'))
  const child = spawn(program, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  const address = await new Promise((ok, no) => {
    let text = ''
    child.stderr.on('data', d => { text += d; const m = text.match(/ws:\/\/\S+/); if (m) ok(m[0]) })
    child.on('exit', () => no(new Error(`The browser quit: ${text.slice(-300)}`)))
    setTimeout(() => no(new Error('The browser did not start')), 20000).unref()
  })
  const socket = new WebSocket(address)
  await new Promise(ok => { socket.onopen = ok })
  let id = 0
  const waiting = new Map()
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    const w = waiting.get(m.id)
    if (!w) return
    waiting.delete(m.id)
    m.error ? w[1](new Error(m.error.message)) : w[0](m.result)
  }
  const raw = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); socket.send(JSON.stringify({ id, method, params, sessionId })) })
  return {
    async tab() {
      const { targetId } = await raw('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await raw('Target.attachToTarget', { targetId, flatten: true })
      const send = (method, params) => raw(method, params, sessionId)
      const run = async (code, ...args) => {
        const r = await send('Runtime.evaluate', { expression: typeof code === 'function' ? `(${code})(${args.map(a => JSON.stringify(a)).join(',')})` : code, awaitPromise: true, returnByValue: true })
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
        return r.result.value
      }
      return { send, run }
    },
    async close() {
      socket.close()
      child.kill()
      await Promise.race([new Promise(ok => child.once('exit', ok)), sleep(3000)])
      for (let i = 0; i < 5; i++) try { return rmSync(home, { recursive: true, force: true }) } catch { await sleep(200) }
    },
  }
}
