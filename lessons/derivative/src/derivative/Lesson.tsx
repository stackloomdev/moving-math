import { useEffect, useState } from 'react'
import { Explain, type Step } from '../explain/Explain'
import { Predict, Slider, Tex, useSize } from '../explain/parts'
import { linear, useScene } from '../explain/useScene'
import { say } from '../lang'
import { edgeGap, fmt, Stage, type Plant, type Ride } from './Stage'
import { blend, FAR, place, terrains, type Scene, type TerrainId } from './terrains'

const PLAYGROUND: TerrainId[] = ['square', 'double', 'sine', 'exp', 'abs']
const DISTANCES = [1, 0.1, 0.01, 0.001]
const NEAREST = -3

/** Steps 2 to 4: the rider stands at x = 1 and the camera looks at the right half */
const beside = { x: 1, x0: -1.5, x1: 2.9, y0: -0.7, y1: 5 }

const sketch = (d: string) => (
  <svg viewBox="0 0 72 44" aria-hidden="true"><path className="ax" d="M4 22H68M36 3V41" /><path d={d} /></svg>
)

export function DerivativeLesson() {
  const { scene: s, set, to } = useScene<Scene>(place('hills'))
  const [stageRef, size] = useSize()
  const [step, setStep] = useState('')
  const [terrain, setTerrain] = useState<TerrainId>('hills')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [closest, setClosest] = useState(FAR)

  const { f, df } = blend(s)
  const m = df(s.x)
  const h = 10 ** s.logH
  const rope = (f(s.x + h) - f(s.x)) / h
  const ropeDigits = h > 0.05 ? 2 : 3
  const corner = terrain === 'abs' && s.x === 0

  useEffect(() => { if (s.logH < closest) setClosest(s.logH) }, [s.logH, closest])
  const arrived = closest < NEAREST + 0.01

  const answer = (question: string, id: string) => setAnswers(a => ({ ...a, [question]: id }))
  const touch = (what: string) => { if (!touched[what]) setTouched(t => ({ ...t, [what]: true })) }

  const goTo = (id: string, first: boolean) => {
    const views: Record<string, [TerrainId, Partial<Scene>]> = {
      board: ['hills', { gauge: 1, labels: 0 }],
      flag: ['square', { ...beside, flag: 1 }],
      closer: ['square', { ...beside, flag: 1, logH: answers.limit ? NEAREST : FAR }],
      zoom: ['square', beside],
      record: ['square', { split: 1, trace: answers.shape ? 1 : 0 }],
      terrains: ['square', { split: 1, trace: 1 }],
    }
    const [ground, extra] = views[id]
    setStep(id)
    setTerrain(ground)
    to(place(ground, extra), first ? 0 : 900)
  }

  const pullFlag = async () => {
    setClosest(FAR)
    if (await to({ logH: FAR }, 400)) to({ logH: NEAREST }, 4500, linear)
  }

  const sweep = async () => {
    const [a, b] = terrains.square.range
    if (await to({ x: a, trace: 0 }, 600)) to({ x: b, trace: 1 }, 4500, linear)
  }

  const choose = (id: TerrainId) => {
    setTerrain(id)
    to(place(id, { split: 1, trace: 1 }))
  }

  const ride: Ride = {
    range: terrains[terrain].range,
    snap: x => {
      const { range: [lo, hi], flats } = terrains[terrain]
      const c = Math.min(hi, Math.max(lo, x))
      if (terrain === 'abs') return Math.abs(c) < 0.08 ? 0 : c
      return flats.find(p => Math.abs(p - c) < 0.06) ?? c
    },
    go: x => {
      set({ x })
      touch('rider')
      if (Math.abs(df(x)) < 1e-6) touch('flat')
    },
  }
  const plant: Plant = {
    range: step === 'flag' ? [1.2, 2] : [1.001, 2],
    go: x => { set({ logH: Math.log10(x - 1) }); touch('flag') },
  }

  const steepness = Math.abs(m) < 0.005
    ? say(
        <>The board is level right now. Move right and it neither rises nor drops: <b>the slope is 0</b>.</>,
        <>现在板子是平的，往右走不升也不降，<b>斜率是 0</b>。</>)
    : say(
        <>For every square you move right, the board {m > 0 ? 'rises' : 'drops'} {fmt(Math.abs(m))} squares, so <b>its slope is {fmt(m)}</b>.</>,
        <>现在每往右 1 格，板子就{m > 0 ? '升高' : '下降'} {fmt(Math.abs(m))} 格，所以<b>斜率是 {fmt(m)}</b>。</>)

  const steps: Step[] = [
    {
      id: 'board', title: say('Take a ride', '先滑一滑'), body: () => <>
        <p>{say('Drag the snowboarder. As the hill changes, so does the tilt of the board.', '拖动滑雪的人。坡一变，脚下的板子就跟着变斜。')}</p>
        <p>{steepness}{say(
          <> That number is the <b>derivative</b> of the hill at this point.</>,
          <>这个数，就是雪坡在这一点的<b>导数</b>。</>)}</p>
        <p className="task">{touched.flat
          ? say('Found one! At every peak and every valley the board is level, and the derivative is 0.', '找到了！坡顶和坡底，板子都是平的，导数是 0。')
          : say('Try this: find a spot where the board lies perfectly level.', '试试看：找一个板子完全放平的地方。')}</p>
      </>,
    },
    {
      id: 'flag', title: say('Borrow a flag', '借一面旗来算'), body: () => <>
        <p>{say(
          <>Here is a simpler hill: <Tex>y = x^2</Tex>, with the rider at <Tex>x = 1</Tex>. How do we work out the board’s slope?</>,
          <>换个简单的雪坡：<Tex>y = x^2</Tex>，人站在 <Tex>x = 1</Tex>。板子的斜率怎么算？</>)}</p>
        <p>{say(
          <>Slope = rise ÷ run, and that takes <b>two points</b>. The rider stands on just one. So plant a flag nearby and pull a rope to it. A rope has two ends, so its slope can be worked out.</>,
          <>斜率 = 升高多少 ÷ 往右多少，要有<b>两个点</b>才能算，可人只站在一个点上。那就在旁边插一面旗，拉根绳子。绳子有两头，能算。</>)}</p>
        <Tex block>{`\\text{${say('rope slope', '绳子的斜率')}}=\\frac{\\text{${say('rise', '升高')}}}{\\text{${say('run', '往右')}}}=\\frac{${fmt(f(s.x + h) - f(s.x))}}{${fmt(h)}}=${fmt(rope)}`}</Tex>
        <p>{say('Drag the flag and watch the rope. It doesn’t line up with the board yet, so this isn’t our answer.', '拖动旗子，看绳子怎么变。它和板子还没对齐，所以这还不是我们要的答案。')}</p>
      </>,
    },
    {
      id: 'closer', title: say('Bring the flag closer', '把旗挪到脚边'), body: () => <>
        <Predict ask={say('as the flag gets closer, what does the rope’s slope approach?', '旗子越挪越近，绳子的斜率会越来越接近多少？')} answer="two" picked={answers.limit}
          onPick={id => { answer('limit', id); pullFlag() }}
          options={[
            { id: 'zero', label: say('0, because the distance disappears', '0，因为没有距离了'), reply: say('The run shrinks, but the rise shrinks along with it, so one divided by the other doesn’t go to 0. Watch the flag:', '往右的距离在变小，升高的也在一起变小，两个相除，结果不会跟着变成 0。看旗子走一遍：') },
            { id: 'two', label: '2', reply: say('Yes, 2. Watch the flag:', '对，就是 2。看旗子走一遍：') },
            { id: 'none', label: say('Nothing, it becomes 0 ÷ 0', '算不出来，变成 0 ÷ 0'), reply: say('With the flag right at the rider’s feet, it really is 0 ÷ 0. But at any distance short of that there is still an answer. Watch the flag:', '旗子真到了脚下，确实是 0 ÷ 0。但只要还差一点点，就一直算得出来。看旗子走一遍：') },
          ]}>
          <table>
            <tbody>
              <tr><th scope="row">{say('Distance', '旗子距离')} <Tex>h</Tex></th>{DISTANCES.map(d => <td key={d}>{d}</td>)}</tr>
              <tr><th scope="row">{say('Rope slope', '绳子斜率')}</th>{DISTANCES.map(d => (
                <td key={d}>{closest <= Math.log10(d) + 0.01 ? <b>{fmt(2 + d, Math.max(0, String(d).length - 2))}</b> : '…'}</td>
              ))}</tr>
            </tbody>
          </table>
          <Slider id="distance" label={say('Move it yourself', '自己挪挪看')} display={`h = ${fmt(h, 3)}`} min={0} max={-NEAREST} value={-s.logH}
            onChange={v => set({ logH: -v })} />
          {arrived && <>
            <p>{say('Simplify the formula and you can see why it is 2:', '把式子化简，就知道为什么是 2：')}</p>
            <Tex block>{'\\frac{(1+h)^2-1}{h}=\\frac{2h+h^2}{h}=2+h'}</Tex>
            <p>{say(
              <>The smaller <Tex>h</Tex> gets, the closer this is to 2, and the rope lines up with the board. So the derivative of the hill at <Tex>x=1</Tex> is <b>2</b>.</>,
              <><Tex>h</Tex> 越小，结果越接近 2，绳子也就和板子重合了。所以雪坡在 <Tex>x=1</Tex> 的导数是 <b>2</b>。</>)}</p>
          </>}
          <button type="button" className="quiet" onClick={pullFlag}>{say('Play it again', '再看一遍')}</button>
        </Predict>
      </>,
    },
    {
      id: 'zoom', title: say('Up close, the hill is straight', '凑近看，坡是直的'), body: () => {
        const gap = edgeGap(s, size)
        const pixels = fmt(gap, gap < 10 ? 1 : 0)
        return <>
          <p>{say('Why does moving the flag closer work? Zoom in on the rider’s feet and look at the hill.', '为什么把旗挪近就行？对着人的脚下放大，看看雪坡。')}</p>
          <Slider id="zoom" label={say('Zoom', '放大')} display={`${Math.round(10 ** s.logZoom)}${say('×', ' 倍')}`} min={0} max={3} value={s.logZoom}
            onChange={v => set({ logZoom: v })} />
          <p className="task">{gap >= 1
            ? say(
                <>At the edge of the picture, the hill and the board’s line are still <b>{pixels}</b> pixels apart.</>,
                <>在画面边上，雪坡和板子所在的直线还差 <b>{pixels}</b> 个像素。</>)
            : say(
                <>At the edge of the picture, the hill and the board’s line are <b>less than 1 pixel</b> apart. You can’t tell them apart any more.</>,
                <>在画面边上，雪坡和板子所在的直线相差<b>不到 1 个像素</b>，已经分不出来了。</>)}</p>
          <p>{say(
            <>Get close enough to a curved hill and it looks like a straight line. <b>The derivative is the slope of that line.</b></>,
            <>弯弯的坡，只要凑得够近，看上去就是一条直线。<b>导数就是这条直线的斜率。</b></>)}</p>
        </>
      },
    },
    {
      id: 'record', title: say('Write down every slope', '每一点都记下来'), body: () => <>
        <p>{say('There is a second graph under the hill. Wherever the rider goes, it marks the slope there with a dot. The steeper the hill, the further the dot is from 0.', '雪坡下面多了一张图：人滑到哪，就把那里的斜率记成一个点。坡越陡，点离 0 越远。')}</p>
        <Predict ask={say('ride from left to right, and what shape do the dots make?', '从左滑到右，这些点会连成什么形状？')} answer="line" picked={answers.shape}
          onPick={id => { answer('shape', id); sweep() }}
          options={[
            { id: 'bowl', label: say('Another U', '也是 U 形'), sketch: sketch('M10 5C22 39 50 39 62 5'), reply: say('The hill is a U, but its slope isn’t. The left side goes down, so the slope is negative. At the bottom it is 0. Only on the right, going up, does it turn positive.', '雪坡是 U 形，斜率却不是：左边是下坡，斜率是负的；最低点是 0；右边是上坡，斜率才变成正的。') },
            { id: 'line', label: say('A slanted line', '斜着的直线'), sketch: sketch('M12 40L60 4'), reply: say('Yes, a slanted line.', '对，是一条斜着的直线。') },
            { id: 'flat', label: say('A flat line', '平的直线'), sketch: sketch('M8 11H64'), reply: say('A flat line would mean the hill is equally steep everywhere. This one is steep at the sides and level in the middle.', '平的直线表示处处一样陡，可这个坡两边陡、中间平。') },
          ]}>
          <p>{say(
            <>For every square you move right, the slope grows by exactly 2, so the line is <Tex>y=2x</Tex>. It is called the <b>derivative</b> of <Tex>x^2</Tex>:</>,
            <>每往右 1 格，斜率正好多 2，所以这条线是 <Tex>y=2x</Tex>。它就是 <Tex>x^2</Tex> 的<b>导函数</b>：</>)}</p>
          <Tex block>{"(x^2)'=2x"}</Tex>
          <button type="button" className="quiet" onClick={sweep}>{say('Ride it again', '再滑一遍')}</button>
        </Predict>
      </>,
    },
    {
      id: 'terrains', title: say('Try other hills', '换个雪场'), body: () => {
        const t = terrains[terrain]
        return <>
          <div className="chips" role="group" aria-label={say('Choose a hill', '选择雪坡')}>
            {PLAYGROUND.map(id => (
              <button key={id} type="button" aria-pressed={id === terrain} onClick={() => choose(id)}><Tex>{terrains[id].tex}</Tex></button>
            ))}
          </div>
          <dl>
            <div><dt>{say('Hill', '雪坡')}</dt><dd><Tex>{`f(x)=${t.tex}`}</Tex></dd></div>
            <div><dt>{say('Slope', '斜率')}</dt><dd><Tex>{`f'(x)=${t.dtex}`}</Tex></dd></div>
          </dl>
          <p>{corner
            ? say('The slope is −1 on the left and 1 on the right, and the board can’t follow both. At the corner there is no derivative.', '左边的斜率是 −1，右边的斜率是 1，板子不知道该听谁的。所以在尖角这一点，没有导数。')
            : t.note}</p>
          <p>{say('Drag the rider and watch the dot on the slope graph.', '拖动滑雪的人，看斜率图上的点怎么跟着走。')}</p>
        </>
      },
    },
  ]

  const locked = step === 'flag' || step === 'closer' || step === 'zoom'
  const board = say('board', '板子')
  const boardTag = corner ? say('no slope', '没有斜率')
    : step === 'flag' || (step === 'closer' && !arrived) ? `${board} ?`
    : step === 'closer' ? `${board} 2`
    : `${say('slope', '斜率')} ${fmt(m)}`

  return (
    <Explain title={say('A derivative is how tilted the snowboard is', '导数，就是滑雪板有多斜')} steps={steps} onStep={goTo}
      stageRef={stageRef} stageLabel={say('A snowy hill you can play with', '可以拖动的雪场')}
      stage={<Stage s={s} size={size} terrain={terrain} boardTag={boardTag} ropeTag={`${say('rope', '绳子')} ${fmt(rope, ropeDigits)}`}
        hint={step === 'board' && !touched.rider ? 'rider' : step === 'flag' && !touched.flag ? 'flag' : undefined}
        ride={locked ? undefined : ride} plant={step === 'flag' || step === 'closer' ? plant : undefined} />} />
  )
}
