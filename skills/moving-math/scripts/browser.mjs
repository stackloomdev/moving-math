// Finds a Chrome, Chromium or Edge on this computer and talks to it. Nothing has to be installed for it
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

export const sleep = ms => new Promise(r => setTimeout(r, ms))

/** Every browser there is, best first. The windowless ones come last: they draw slowly, but start where nothing else can */
export function findBrowsers() {
  const installed = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright'), join(process.env.LOCALAPPDATA ?? homedir(), 'ms-playwright')].filter(existsSync)
  const playwright = (name, paths) => installed.flatMap(dir => readdirSync(dir).filter(d => name.test(d)).sort().reverse().flatMap(d => paths.map(p => join(dir, d, p))))
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
    .flatMap(dir => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(p => join(dir, p)))
  const mac = ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`)
  const linux = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']
    .map(n => (process.platform === 'linux' ? spawnSync('which', [n], { encoding: 'utf8' }).stdout?.trim() : '')).filter(Boolean)
  const chromium = playwright(/^chromium-\d/, ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-win/chrome.exe'])
  const shells = playwright(/^chromium_headless_shell-/, ['mac-arm64', 'mac-x64', 'linux64', 'win64'].map(p => `chrome-headless-shell-${p}/chrome-headless-shell`).concat('chrome-mac/headless_shell', 'chrome-linux/headless_shell'))
  return [process.env.CHROME_PATH, ...mac, ...windows, ...linux, ...chromium, ...shells].filter(p => p && existsSync(p))
}
export const findChrome = () => findBrowsers()[0]

/** Start one out of sight, with a profile of its own that is thrown away afterwards. If it will not start, try the next */
export async function open(programs = findBrowsers()) {
  const problems = []
  for (const program of [programs].flat()) {
    const simple = /headless.shell/.test(program)
    try { return Object.assign(await start(program, simple ? ['--headless', '--no-sandbox', '--single-process'] : ['--headless=new', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]), { program, simple }) } catch (error) { problems.push(`${program}: ${error.message}`) }
  }
  throw Object.assign(new Error('No browser would start'), { problems })
}

async function start(program, flags) {
  const home = mkdtempSync(join(tmpdir(), 'moving-math-'))
  const clean = async () => { for (let i = 0; i < 5; i++) try { return rmSync(home, { recursive: true, force: true }) } catch { await sleep(200) } }
  // Talk through a pipe and not through a port, because agents often run commands without a network
  const child = spawn(program, [
    ...flags, '--remote-debugging-pipe', `--user-data-dir=${home}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--enable-unsafe-swiftshader', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] })
  let id = 0
  let heard = ''
  let last = ''
  const waiting = new Map()
  child.stderr.on('data', d => { last = (last + d).slice(-300) })
  child.stdio[3].on('error', () => {}) // it quit while we were still talking
  child.stdio[4].setEncoding('utf8').on('data', text => {
    const messages = (heard + text).split('\0')
    heard = messages.pop()
    for (const message of messages) {
      const m = JSON.parse(message)
      const w = waiting.get(m.id)
      if (!w) continue
      waiting.delete(m.id)
      m.error ? w[1](new Error(m.error.message)) : w[0](m.result)
    }
  })
  child.on('exit', () => { for (const [, no] of waiting.values()) no(new Error(`The browser quit. ${last.trim().split('\n').pop()}`)); waiting.clear() })
  child.on('error', () => {})
  const raw = (method, params = {}, sessionId) => new Promise((ok, no) => {
    if (child.exitCode !== null || child.signalCode) return no(new Error('The browser quit'))
    waiting.set(++id, [ok, no])
    child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0')
  })
  const close = async () => {
    child.kill()
    if (child.exitCode === null && !child.signalCode) await Promise.race([new Promise(ok => child.once('exit', ok)), sleep(3000)])
    await clean()
  }
  let timer
  try {
    await Promise.race([raw('Browser.getVersion'), new Promise((_, no) => { timer = setTimeout(() => no(new Error('It did not answer')), 20000) })])
  } catch (error) {
    await close()
    throw error
  } finally { clearTimeout(timer) }
  return {
    close,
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
  }
}
