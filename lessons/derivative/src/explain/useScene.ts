import { useCallback, useEffect, useRef, useState } from 'react'

type Ease = (t: number) => number
type Tween = { from: number; to: number; start: number; ms: number; ease: Ease; end: (finished: boolean) => void }

export const easeInOut: Ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
export const linear: Ease = t => t

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A picture is just a set of numbers.
 * to() eases them to new values. set() changes them at once and cancels any easing on the same names,
 * so a user can grab something mid-animation without a fight.
 */
export function useScene<S extends Record<string, number>>(initial: S) {
  const [scene, setScene] = useState(initial)
  const latest = useRef(initial)
  const tweens = useRef(new Map<keyof S, Tween>())
  const frame = useRef(0)

  const commit = useCallback((patch: Partial<S>) => {
    latest.current = { ...latest.current, ...patch }
    setScene(latest.current)
  }, [])

  const tick = useCallback((now: number) => {
    const patch: Partial<S> = {}
    const finished: Tween[] = []
    for (const [key, w] of tweens.current) {
      const t = Math.min(1, Math.max(0, (now - w.start) / w.ms))
      patch[key] = (w.from + (w.to - w.from) * w.ease(t)) as S[keyof S]
      if (t === 1) {
        tweens.current.delete(key)
        finished.push(w)
      }
    }
    commit(patch)
    frame.current = tweens.current.size ? requestAnimationFrame(tick) : 0
    finished.forEach(w => w.end(true))
  }, [commit])

  const set = useCallback((patch: Partial<S>) => {
    for (const key in patch) {
      tweens.current.get(key)?.end(false)
      tweens.current.delete(key)
    }
    commit(patch)
  }, [commit])

  /** Resolves to true if it ran to the end, false if it was interrupted. */
  const to = useCallback((target: Partial<S>, ms = 900, ease: Ease = easeInOut) => {
    if (ms === 0 || reducedMotion()) {
      set(target)
      return Promise.resolve(true)
    }
    const start = performance.now()
    const all = Object.keys(target).map(key => new Promise<boolean>(end => {
      tweens.current.get(key)?.end(false)
      tweens.current.set(key, { from: latest.current[key], to: target[key] as number, start, ms, ease, end })
    }))
    if (!frame.current) frame.current = requestAnimationFrame(tick)
    return Promise.all(all).then(ends => ends.every(Boolean))
  }, [set, tick])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return { scene, set, to }
}
