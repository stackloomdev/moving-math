import katex from 'katex'
import { memo, useCallback, useRef, useState, type ReactNode } from 'react'
import { say } from '../lang'

/** A formula */
export const Tex = memo(function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, strict: 'ignore', throwOnError: false })
  return <span className={block ? 'tex block' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />
})

export type Option = { id: string; label: string; sketch?: ReactNode; reply: string }

type PredictProps = {
  ask: string
  options: Option[]
  answer: string
  picked: string | undefined
  onPick: (id: string) => void
  /** The explanation that appears once an answer is picked */
  children: ReactNode
}

/** Guess first, then see the answer */
export function Predict({ ask, options, answer, picked, onPick, children }: PredictProps) {
  const reply = options.find(o => o.id === picked)?.reply
  const state = (id: string) => (!picked ? '' : id === answer ? 'right' : id === picked ? 'wrong' : 'other')
  return (
    <>
      <fieldset className="predict">
        <legend>{say('Take a guess: ', '先猜一下：')}{ask}</legend>
        <div className={options[0].sketch ? 'options sketches' : 'options'}>
          {options.map(o => (
            <button key={o.id} type="button" className={`option ${state(o.id)}`} disabled={!!picked} onClick={() => onPick(o.id)}>
              {o.sketch}
              <span>{o.label}</span>
              {picked && o.id === answer && <em>{say('answer', '答案')}</em>}
              {picked === o.id && o.id !== answer && <em>{say('your pick', '你选的')}</em>}
            </button>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">{picked && <><p>{reply}</p>{children}</>}</div>
    </>
  )
}

type SliderProps = {
  id: string
  label: string
  display: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}

export function Slider({ id, label, display, value, min, max, onChange }: SliderProps) {
  return (
    <div className="slider">
      <label htmlFor={id}>{label}<output htmlFor={id}>{display}</output></label>
      <input id={id} type="range" min={min} max={max} step={(max - min) / 300} value={value} aria-valuetext={display}
        style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
        onChange={e => onChange(+e.target.value)} />
    </div>
  )
}

/** Measure an element and keep up with it as the window changes */
export function useSize() {
  const [size, setSize] = useState({ w: 0, h: 0 })
  const observer = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect()
    if (!el) return
    observer.current = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    observer.current.observe(el)
  }, [])
  return [ref, size] as const
}
