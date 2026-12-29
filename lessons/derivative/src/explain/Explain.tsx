import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { say } from '../lang'

export type Step = { id: string; title: string; body: () => ReactNode }

type Props = {
  title: string
  steps: Step[]
  stage: ReactNode
  stageRef: Ref<HTMLDivElement>
  stageLabel: string
  /** Called when the step changes. first is true when the page has just opened and nothing should ease */
  onStep: (id: string, first: boolean) => void
}

/** The shell of a lesson: one picture plus text, step by step. The step's name goes into the URL hash, so any step can be linked to. */
export function Explain({ title, steps, stage, stageRef, stageLabel, onStep }: Props) {
  const fromHash = () => Math.max(0, steps.findIndex(s => `#${s.id}` === location.hash))
  const [i, setI] = useState(fromHash)
  const first = useRef(true)
  const panel = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const sync = () => setI(fromHash())
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    onStep(steps[i].id, first.current)
    if (!first.current) {
      scrollTo(0, 0)
      panel.current?.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
    first.current = false
  }, [i])

  const go = (n: number) => {
    setI(n)
    location.hash = steps[n].id
  }
  const last = i === steps.length - 1

  return (
    <main className="explain">
      <section className="stage" ref={stageRef} aria-label={stageLabel}>{stage}</section>
      <section className="panel" ref={panel}>
        <h1>{title}</h1>
        <nav className="steps" aria-label={say('Steps', '步骤')}>
          {steps.map((s, n) => (
            <button key={s.id} type="button" title={s.title} aria-label={say(`Step ${n + 1}: ${s.title}`, `第 ${n + 1} 步：${s.title}`)}
              aria-current={n === i ? 'step' : undefined} className={n < i ? 'done' : ''} onClick={() => go(n)}><i /></button>
          ))}
        </nav>
        <article key={steps[i].id}>
          <h2 ref={heading} tabIndex={-1}>{steps[i].title}</h2>
          {steps[i].body()}
        </article>
        <footer>
          {i > 0 && <button type="button" className="quiet" onClick={() => go(i - 1)}>{say('Back', '上一步')}</button>}
          <button type="button" className="main" onClick={() => go(last ? 0 : i + 1)}>
            {last ? say('Start over', '从头再看一遍') : say('Next: ', '下一步：') + steps[i + 1].title}
          </button>
        </footer>
      </section>
    </main>
  )
}
