// The catalog: name, colors, explanation and controls of every animation on the site.
// Text comes in two languages as { en, zh }. fade: let the picture fade into the ground where it meets the text.
// ask is what an AI was told to make it, the language that was in, and which AI it was
import { birthday, words as party } from './birthday.js'
import { complex } from './complex.js'
import { descent } from './descent.js'
import { doors } from './doors.js'
import { eigenvectors, MIRROR, QUARTER, words as matrix } from './eigenvectors.js'
import { fourier } from './fourier.js'
import { honeycomb, words as comb } from './honeycomb.js'
import { hopf } from './hopf.js'
import { hyperbolic } from './hyperbolic.js'
import { julia } from './julia.js'
import { pagerank } from './pagerank.js'
import { pendulum } from './pendulum.js'
import { planets } from './planets.js'
import { primes } from './primes.js'
import { rainbow } from './rainbow.js'
import { skier } from './skier.js'
import { sky } from './sky.js'
import { slide, words as race } from './slide.js'
import { GOLDEN, sunflower } from './sunflower.js'
import { turing } from './turing.js'

const number = (v, d = 2) => v.toFixed(d).replace('-', '−')
const both = words => ({ en: { words: words.en }, zh: { words: words.zh } })
const lettering = '400 1em "Abril Fatface","Noto Serif SC","Songti SC","SimSun",serif'

export const demos = [
  {
    id: 'fourier', scene: fourier, size: 'big', bg: '#e8301c', ink: '#ffffff',
    options: {
      en: { font: lettering, words: ['math', 'π', 'hello', '数学'] },
      zh: { font: lettering, words: ['数学', '你好', 'π', 'Hello'] },
    },
    title: { en: 'Circles write your name', zh: '圆，写出你的名字' },
    line: { en: 'Type anything. A crowd of spinning circles will draw it.', zh: '输入任何字，一群旋转的圆会把它描出来。' },
    text: {
      en: 'Any outline can be split into circles, each turning at its own steady speed: once per lap, twice, three times, and so on. Stack them tip to tail, and the last one traces the original shape. More circles, finer detail. That is a Fourier series, and a close cousin of it compresses the music and photos on your phone.',
      zh: '每一笔的轮廓，都能拆成一串匀速转动的圆：有的每圈转 1 次，有的转 2 次、3 次……把它们首尾相接，最后一个圆的笔尖，就会走出原来的形状。圆越多，细节越准。这就是傅里叶级数，手机压缩音乐和照片也靠它的近亲。',
    },
    tex: 'f(t)=\\sum_{k} c_k\\,e^{2\\pi i k t}',
    controls: [
      { type: 'text', label: { en: 'What to write', zh: '写什么' }, placeholder: { en: 'Your name', zh: '你的名字' }, max: 12, apply: v => ({ words: [v] }) },
      { type: 'range', key: 'circles', label: { en: 'Circles per outline', zh: '每条轮廓用几个圆' }, min: 1, max: 300, step: 1, format: v => ({ en: `${v}`, zh: `${v} 个` }) },
    ],
  },
  {
    id: 'julia', scene: julia, bg: '#06303a', ink: '#fff1d8',
    title: { en: 'Nudge one number', zh: '动一点，全都变' },
    line: { en: 'And the whole picture rearranges itself.', zh: '朱利亚集：挪动一个数，整幅图案跟着重来。' },
    text: {
      en: 'There is only one rule: square a number, add c, repeat. Points that fly away are colored by how fast they leave; points that never leave stay in the middle. Move c a little and you get a completely different picture, called a Julia set. The map in the corner is the Mandelbrot set, and the red dot shows where c is now.',
      zh: '规则只有一条：把一个数平方，再加上 c，反复做。很快飞走的点按快慢上色，永远飞不走的留在中间。c 只挪一点点，整幅图就变成另一个样子。右下角的地图是曼德博集，红点标出 c 现在在哪。',
    },
    tex: 'z\\;\\mapsto\\;z^2+c',
    hint: { en: 'Press and drag the picture to move c.', zh: '按住画面拖动，改变 c。' },
    readout: s => (s.c ? `c = ${number(s.c[0], 3)} ${s.c[1] < 0 ? '−' : '+'} ${Math.abs(s.c[1]).toFixed(3)}i` : ''),
    controls: [{ type: 'action', label: { en: 'Let it wander', zh: '让它自己走' }, apply: { auto: true } }],
  },
  {
    id: 'sunflower', scene: sunflower, bg: '#14603a', ink: '#ffe98a',
    title: { en: 'Why sunflowers turn 137.5°', zh: '向日葵的 137.5°' },
    line: { en: 'Miss the angle by a hair and the flower falls apart.', zh: '角度只偏一点点，整朵花就散开了。' },
    text: {
      en: 'Every new seed turns by the same angle. At 137.5° the seeds pack evenly and no space is wasted. Half a degree off, and the head splits into spokes. The angle comes from the golden ratio, the number that is hardest to approximate with a fraction, so the seeds never line up.',
      zh: '每长出一颗种子，就转过同一个角度。转 137.5° 时，种子铺得最均匀，一点空隙都不浪费。只偏半度，就会裂成一条条缝。这个角度来自黄金比例，它最“不像分数”，所以种子永远不会排成直线。',
    },
    tex: '\\theta_n=n\\cdot 137.5^\\circ,\\qquad r_n=\\sqrt{n}',
    controls: [
      { type: 'range', key: 'angle', label: { en: 'Turn per seed', zh: '每次转多少度' }, min: 130, max: 145, step: 0.01, start: GOLDEN, live: s => s.now, format: v => `${v.toFixed(2)}°` },
      { type: 'range', key: 'seeds', label: { en: 'Seeds', zh: '种子' }, min: 50, max: 2400, step: 10, format: v => ({ en: `${v}`, zh: `${v} 颗` }) },
      { type: 'action', label: { en: 'Back to the golden angle', zh: '回到黄金角' }, apply: { angle: GOLDEN } },
    ],
  },
  {
    id: 'doors', scene: doors, size: 'tall', bg: '#3420ad', ink: '#fff5d6',
    ask: { en: 'The three doors problem: is switching really better? Explain it to me with an animation', zh: '三扇门的问题，换门真的更好吗？用动画给我讲明白', from: 'zh', by: 'Codex' },
    title: { en: 'Switch doors, and win twice as often', zh: '换一扇门，胜率翻倍' },
    line: { en: 'A car, two goats, and all three games at once. Count the cars.', zh: '一辆车，两只羊，三种情况一次演完，数数赢了几辆车。' },
    text: {
      en: 'Each row is one game, and all three are equally likely. Your first pick, the red door, is right once in three. The host knows where the car is and always opens a door with a goat. So if your first pick was wrong, the car has to be behind the last door, and switching wins twice in three. That is the Monty Hall problem.',
      zh: '一排就是一局，车藏在哪扇门后，三种机会一样大。红门是你先选的，猜中的机会是 1/3。主持人知道车在哪，总会打开一扇有羊的门。要是你一开始猜错了，剩下的蓝门后一定是车，所以换门能赢 2/3。这叫三门问题。',
    },
    hint: { en: 'Tap a door to pick it. Drag sideways to go back and forth.', zh: '点一扇门重新选，左右拖动可以倒回去看。' },
    controls: [
      { type: 'choice', key: 'first', label: { en: 'Your first pick', zh: '你先选哪扇门' }, options: [[1, { en: 'Door 1', zh: '1 号' }], [2, { en: 'Door 2', zh: '2 号' }], [3, { en: 'Door 3', zh: '3 号' }]] },
    ],
  },
  {
    id: 'birthday', scene: birthday, size: 'big', bg: '#ffd21f', ink: '#2d0a5e', options: both(party),
    ask: { en: 'Explain the birthday paradox with an animation', zh: '用动画讲讲生日悖论', from: 'zh', by: 'Claude' },
    title: { en: '23 guests, and half the balloons are gone', zh: '23 个人，一半机会撞生日' },
    line: { en: 'Every balloon is a party. Two guests with the same birthday, and it bursts.', zh: '每个气球是一场派对，有两人同一天生日就爆。' },
    text: {
      en: 'Each balloon is a party, and the beads are its guests, placed around a ring by birthday. The closer two birthdays, the redder the balloon. The same day, and bang! At 23 guests half are gone, because every pair counts, and 23 people make 253 pairs. That is the birthday paradox.',
      zh: '每个气球是一场派对，小圆珠是客人，按生日围成一圈。生日越近，气球越红；同一天，砰！才 23 人就爆掉一半：不光你要跟人比，每两个人都要比，一共 253 对。这就是生日悖论。',
    },
    tex: '1-\\tfrac{364}{365}\\cdot\\tfrac{363}{365}\\cdots\\tfrac{343}{365}\\approx 50.7\\%',
    hint: { en: 'Press and hold to blow up a balloon of your own.', zh: '按住画面，吹爆一个自己的气球。' },
    controls: [
      { type: 'range', key: 'people', label: { en: 'Guests at each party', zh: '每场派对的人数' }, min: 1, max: 80, step: 1, start: 4, live: s => s.now ?? 4, format: v => ({ en: `${v}`, zh: `${v} 人` }) },
      { type: 'choice', key: 'rule', label: { en: 'It bursts when', zh: '谁和谁同一天才爆' }, options: [['any', { en: 'any two match', zh: '任意两人' }], ['me', { en: 'one matches you', zh: '有人和你' }]] },
    ],
  },
  {
    id: 'hyperbolic', scene: hyperbolic, bg: '#0b2230', ink: '#fff4e2',
    title: { en: 'You can’t reach the edge', zh: '走不到边的圆盘' },
    line: { en: 'Every tile is the same size. They only look smaller far away.', zh: '每一块都一样大，只是越远看着越小。' },
    text: {
      en: 'This is hyperbolic geometry. Every tile in the disk is really the same size; it just looks smaller towards the rim, so you could walk forever and never arrive. In here the angles of a triangle add up to less than 180°, and more shapes fit around a point than on flat paper. Escher’s Circle Limit prints show this same world.',
      zh: '这是双曲几何的世界。圆盘里每一块其实一样大，越靠近边缘，看起来就越小，所以往外走多久都到不了边。在这里，三角形的内角和小于 180°，一个点周围可以挤下更多的图形。埃舍尔的《圆极限》画的就是它。',
    },
    tex: 'ds=\\dfrac{2\\,|dz|}{1-|z|^2}',
    hint: { en: 'Drag to walk around inside.', zh: '按住拖动，在里面走走看。' },
    controls: [{
      type: 'choice', key: 'tiling', label: { en: 'Tiles', zh: '拼法' }, options: [
        ['7,3', { en: '7 sides', zh: '七边形' }], ['5,4', { en: '5 sides', zh: '五边形' }], ['4,5', { en: '4 sides', zh: '四边形' }],
        ['3,7', { en: '3 sides', zh: '三角形' }], ['8,3', { en: '8 sides', zh: '八边形' }],
      ],
    }],
  },
  {
    id: 'planets', scene: planets, size: 'big', bg: '#1c2cf0', ink: '#ffffff', fade: true,
    ask: { en: 'Why do planets move in ellipses? I want something my students can play with', zh: '行星为什么走椭圆？想做个能玩的动画给学生看', from: 'zh', by: 'Claude' },
    title: { en: 'Smash a planet, and a year later it’s whole', zh: '炸碎的行星，一年后自己拼好' },
    line: { en: 'Every piece takes its own ellipse. They all come home at the same moment.', zh: '几千块碎片各走各的椭圆，却在同一刻回到原点。' },
    text: {
      en: 'Follow the red marble: it runs on an ellipse, with the sun off to one side. Every piece has its own ellipse, yet all come home at the same moment, because gravity fades with exactly the square of the distance: twice as far, a quarter of the pull. A hair off, and no loop closes. That is Bertrand’s theorem.',
      zh: '盯住红球：它走的是椭圆，太阳偏在一边。每块碎片的椭圆都不一样，却在同一刻回家，因为引力正好按距离的平方变弱：远一倍，只剩四分之一。差一点点，圈就合不上。这叫伯特兰定理。',
    },
    tex: 'F=\\dfrac{GMm}{r^{2}}',
    hint: { en: 'Press to gather the pieces, drag them anywhere, let go and they burst.', zh: '按住画面，把碎片聚到手里，拖到别处，松手就炸。' },
    controls: [
      { type: 'range', key: 'law', label: { en: 'Power of the distance', zh: '引力按距离的几次方变弱' }, min: 1.8, max: 2.2, step: 0.01, start: 2, live: s => s.now, format: v => ({ en: v.toFixed(2), zh: `${v.toFixed(2)} 次方` }) },
      { type: 'action', label: { en: 'Back to the square', zh: '回到平方' }, apply: { law: 2 } },
    ],
  },
  {
    id: 'primes', scene: primes, bg: '#ffc800', ink: '#1d1208', fade: true,
    ask: { en: 'Is there a pattern in the primes? I want something my students can play with', zh: '质数到底有没有规律？想做个能玩的动画给学生看', from: 'zh', by: 'Claude' },
    title: { en: 'Twist to 30, and the primes fall in line', zh: '拧到 30，质数突然排好了队' },
    line: { en: 'At 29 and 31 they are scattered. At 30 they snap into 8 straight lanes.', zh: '每圈 29 颗、31 颗都散着，拧到 30 颗，一下子站成 8 条直线。' },
    text: {
      en: 'Wind 1, 2, 3… into a spiral, ball by ball. Black balls are primes. With exactly 30 to a turn, all of them except 2, 3 and 5 stand in 8 lanes, because every other lane is a multiple of one of those three. So there is a pattern in where they stand. How far to the next one, nobody has found a simple rule.',
      zh: '把 1、2、3……一颗颗绕成圈，黑球是质数。每圈正好 30 颗时，除了 2、3、5，黑球全站进 8 条道，别的道上都是这三个数的倍数。站哪条道，有规律；下一颗隔多远，至今没人找到简单的规律。',
    },
    tex: 'p=30k+r,\\quad r\\in\\{1,7,11,13,17,19,23,29\\}',
    hint: { en: 'Grab a ball. Drag it around to twist, flick it outwards to fly.', zh: '抓住球：转着拖是拧，往外甩是飞。' },
    controls: [
      { type: 'range', key: 'turn', label: { en: 'Balls to a turn', zh: '每圈' }, min: 6, max: 60, step: 1, start: 28, live: s => s.at, format: (v, s) => (s?.used ? { en: `${s.now}, in ${s.used} lanes`, zh: `${s.now} 颗，${s.used} 条道有黑球` } : { en: number(s?.now ?? v, 1), zh: `${number(s?.now ?? v, 1)} 颗` }) },
      { type: 'choice', key: 'lit', label: { en: 'Black balls', zh: '黑球' }, options: [['primes', { en: 'Primes', zh: '质数' }], ['random', { en: 'Picked by chance', zh: '随机挑' }]] },
    ],
  },
  {
    id: 'hopf', scene: hopf, size: 'tall', bg: '#1b0d38', ink: '#ffffff',
    title: { en: 'The shadow of a 4D sphere', zh: '四维球面的影子' },
    line: { en: 'Endless circles, every two linked, none touching.', zh: '无数个圆两两相扣，却从不相碰。' },
    text: {
      en: 'Four-dimensional space has a sphere too. It can be split into circles so that any two are linked like a chain, yet never touch. We can’t see four dimensions, but we can project them into three, the way an object casts a shadow. This sphere is slowly turning in 4D, so its shadow keeps folding over itself.',
      zh: '四维空间里也有球面，它可以拆成无数个圆，任意两个圆都像锁链一样扣在一起，又永远不相交。我们看不见四维，但能把它投影到三维，就像看影子。现在它正在四维里慢慢转动，所以影子会不停地翻卷。',
    },
    tex: 'S^1\\hookrightarrow S^3\\to S^2',
    hint: { en: 'Drag to look around.', zh: '按住拖动，换个角度看。' },
    controls: [
      { type: 'range', key: 'open', label: { en: 'How much to show', zh: '拼上多少' }, min: 0.1, max: 1, step: 0.01, format: v => `${Math.round(v * 100)}%` },
      { type: 'range', key: 'speed', label: { en: 'Speed in 4D', zh: '在四维里转多快' }, min: 0, max: 4, step: 0.1, format: v => ({ en: `${v.toFixed(1)}×`, zh: `${v.toFixed(1)} 倍` }) },
    ],
  },
  {
    id: 'rainbow', scene: rainbow, size: 'big', bg: '#7ccbff', ink: '#0d1b4c', fade: true,
    ask: { en: 'Why is a rainbow curved? Explain it to me with an animation', zh: '为什么彩虹是弯的？用动画给我讲明白', from: 'zh', by: 'Claude' },
    title: { en: 'A rainbow is a cone, and you are its tip', zh: '彩虹是个圆锥，锥尖在你眼睛里' },
    line: { en: 'Walk around it, and the bow falls apart into drops.', zh: '绕到侧面去看，一道彩虹会散成满天雨滴。' },
    text: {
      en: 'Every ball is a raindrop. Sunlight comes from behind you, and each drop sends it back, brightest about 42° off. So all the color that reaches your eye comes from one cone, and your eye is its tip. From there it looks like a circle, and the ground hides the lower half. (The band is drawn three times too wide.)',
      zh: '彩球都是雨滴。阳光从你背后照来，雨滴把它折回去，偏开 42° 左右最亮。所以送进你眼睛的颜色都来自一个圆锥，锥尖就是你的眼睛。从那里看出去是个圆，地面截掉下半圈，剩下的就是弯的。（色带画宽了三倍。）',
    },
    hint: { en: 'Drag to walk around it, then lift yourself up.', zh: '拖动画面绕到侧面，再把自己升高。' },
    controls: [
      { type: 'range', key: 'high', label: { en: 'How high you stand', zh: '你站得多高' }, min: 0, max: 1, step: 0.01, start: 0, live: s => s.now, format: v => (v < 0.05 ? { en: 'on the ground', zh: '站在地上' } : v < 0.85 ? { en: 'rising', zh: '越升越高' } : { en: 'rain below you too', zh: '脚下也是雨' }) },
    ],
  },
  {
    id: 'pagerank', scene: pagerank, size: 'big', bg: '#ffc400', ink: '#1d1208', fade: true,
    ask: { en: 'I teach CS 101. Make something my students can play with that shows how PageRank decides which page is important', zh: '我教计算机入门课。做个学生能玩的东西，讲讲 PageRank 怎么判断网页重不重要', from: 'en', by: 'Claude' },
    title: { en: 'One famous friend beats ten unknown ones', zh: '大人物推荐一次，胜过小人物十次' },
    line: { en: 'Aim the big stream of marbles at a page nobody visits, and make a star.', zh: '把最粗的那股弹珠引向没人看的网页，它马上就红了。' },
    text: {
      en: 'Each marble is a visitor clicking links at random, in the color of the page it left. The bigger the crowd on a page, the more its links are worth. That is PageRank, the idea Google began with.',
      zh: '每颗弹珠是一个访客，随机点链接，颜色是它刚离开的网页。一个网页上的人越多，它给出的链接就越值钱。这就是 PageRank，谷歌起家的算法。',
    },
    tex: 'r_p=\\frac{0.15}{13}+0.85\\sum_{q\\to p}\\frac{r_q}{\\text{links}_q}',
    hint: { en: 'Grab any stream and aim it at another page.', zh: '抓住任意一股弹珠，引到别的网页上。' },
    readout: s => s.top && {
      en: `${s.top.map(([v, n], i) => `${n} link${n === 1 ? '' : 's'}${i ? '' : n === 1 ? ' brings' : ' bring'} ${v}%${i ? '' : ' of the crowd'}`).join(', ')}.`,
      zh: `${s.top.map(([v, n]) => `${n} 条链接带来 ${v}% 的人`).join('，')}。`,
    },
    controls: [
      { type: 'range', key: 'bored', label: { en: 'Jump to a random page', zh: '随便跳到别的网页' }, min: 0, max: 1, step: 0.01, format: v => `${Math.round(v * 100)}%` },
      { type: 'action', label: { en: 'Start over', zh: '重新开始' }, call: 'again', apply: { bored: 0.15 } },
    ],
  },
  {
    id: 'eigenvectors', scene: eigenvectors, size: 'tall', bg: '#1b0d38', ink: '#ffffff', options: both(matrix),
    ask: {
      en: 'what does an eigenvector actually look like? make me an animation i can play with', zh: '特征向量到底长什么样？给我做个能玩的动画', from: 'en', by: 'Claude',
      more: { en: ', i’m taking linear algebra and all i ever see is formulas', zh: '，我在学线性代数，看来看去全是公式' },
    },
    title: { en: 'Eigenvectors refuse to turn', zh: '特征向量，怎么推都不转向' },
    line: { en: 'Hunt for the directions a matrix cannot knock off their line.', zh: '找出矩阵怎么推也推不歪的方向。' },
    text: {
      en: 'A matrix moves every dot. Most directions swing sideways: orange and pink one way, blue the other. The white chains never leave their line. They are eigenvectors: Av = λv, where λ says how far they stretch.',
      zh: '矩阵会推动每一颗珠子。大多数方向都会偏：橙色和粉色往一边，蓝色往另一边。只有白色珠链始终留在自己那条线上，它们就是特征向量：Av = λv，λ 说的是拉长了几倍。',
    },
    hint: { en: 'Sweep around until Av lines up with v. Drag î or ĵ.', zh: '扫一圈，直到 Av 和 v 重合。î 和 ĵ 也能拖。' },
    controls: [
      { type: 'range', key: 'c', label: { en: 'Bottom-left entry of A', zh: 'A 左下角的数' }, min: -0.8, max: 0.8, step: 0.05, start: 0.7, live: s => s.now, format: v => number(v) },
      { type: 'choice', key: 'm', label: { en: 'Or try', zh: '或者试试' }, options: [[MIRROR, { en: 'A mirror', zh: '照镜子' }], [QUARTER, { en: 'A quarter turn', zh: '转四分之一圈' }]] },
    ],
  },
  {
    id: 'sky', scene: sky, size: 'big', bg: '#1241d6', ink: '#ffffff', fade: true,
    ask: { en: 'Why is the sky blue? Make me an animation', zh: '天为什么是蓝的？做个动画给我看看', from: 'zh', by: 'Codex' },
    title: { en: 'Blue sky, red sunset: the same trick', zh: '蓝天和晚霞，是同一个原因' },
    line: { en: 'Drag the sun down to the sea. Then take away the air.', zh: '把太阳拖到海面，天就红了；抽走空气，天就黑了。' },
    text: {
      en: 'Sunlight is all colors mixed together. Air knocks blue light aside about four times as easily as red, so blue reaches you from everywhere: a blue sky. At sunset the light crosses much more air. The blue gets lost on the way, and red and orange are left. That is Rayleigh scattering.',
      zh: '阳光是各种颜色混在一起的。空气打散蓝光的本事，约是打散红光的四倍，于是蓝光从四面八方照进眼睛，天就蓝了。日落时，光要穿过厚得多的空气，蓝光半路就散掉了，剩下橙和红。这叫瑞利散射。',
    },
    tex: 'I\\;\\propto\\;\\dfrac{1}{\\lambda^{4}}',
    hint: { en: 'Drag the sun down to the sea, then turn the air down to zero.', zh: '把太阳拖到海面，再把空气减到零。' },
    controls: [
      { type: 'range', key: 'air', label: { en: 'Air', zh: '空气' }, min: 0, max: 100, step: 1, format: v => `${v}%` },
      { type: 'choice', key: 'position', label: { en: 'The sun', zh: '太阳' }, options: [['auto', { en: 'Moves', zh: '自己走' }], ['high', { en: 'At noon', zh: '正午' }], ['low', { en: 'Sets', zh: '日落' }]] },
    ],
  },
  {
    id: 'derivative', scene: skier, bg: '#ffffff', ink: '#1d1038',
    options: { en: { label: 'slope' }, zh: { label: '斜率' } },
    page: { en: 'lessons/derivative/index.html', zh: 'lessons/derivative/zh.html' },
    title: { en: 'A derivative is how tilted the snowboard is', zh: '导数就是滑雪板有多斜' },
    line: { en: 'A lesson in six steps. Guess first, then see.', zh: '一堂六步的小课，边玩边猜。' },
  },
  {
    id: 'turing', scene: turing, bg: '#ffc800', ink: '#1d1208',
    title: { en: 'How the leopard got its spots', zh: '豹纹是算出来的' },
    line: { en: 'Two chemicals spread and react. The pattern draws itself.', zh: '两种物质边扩散边反应，花纹自己长出来。' },
    text: {
      en: 'Two chemicals, one fast and one slow, spread out while reacting with each other. Nobody designs the pattern; spots and stripes grow on their own. Alan Turing proposed this in 1952 to explain the markings on animals.',
      zh: '两种化学物质，一种跑得快，一种跑得慢，一边扩散一边反应。没有人设计图案，斑点和条纹会自己长出来。图灵在 1952 年提出了这个想法，用来解释动物身上的花纹。',
    },
    tex: '\\partial_t v=D\\nabla^2 v+uv^2-(F+k)v',
    hint: { en: 'Paint on the picture and the pattern grows from there.', zh: '在画面上涂抹，花纹会从那里长出来。' },
    controls: [{
      type: 'choice', key: 'recipe', label: { en: 'Pattern', zh: '花纹' }, options: [
        ['auto', { en: 'Take turns', zh: '轮流' }], ['leopard', { en: 'Leopard', zh: '豹纹' }], ['maze', { en: 'Maze', zh: '迷宫' }],
        ['coral', { en: 'Coral', zh: '珊瑚' }], ['spots', { en: 'Splitting cells', zh: '分裂' }], ['holes', { en: 'Holes', zh: '孔洞' }],
      ],
    }],
  },
  {
    id: 'pendulum', scene: pendulum, size: 'big', bg: '#ffffff', ink: '#17122b',
    title: { en: 'Almost the same start', zh: '差之毫厘' },
    line: { en: 'Thousands of double pendulums, all let go at once.', zh: '几千个双摆同时松手，起点几乎一模一样。' },
    text: {
      en: 'Thousands of double pendulums are stacked together, each starting a hair apart, so at first you see only one. Seconds later the colors split and each goes its own way. The rules are exact, yet nobody can predict the result for long. That is chaos, and it is why no forecast can tell you the weather a month from now.',
      zh: '几千个双摆叠在一起，起始角度依次只差一丁点，所以开始时看着只有一个。几秒之后，颜色散开，各走各的。规则完全确定，结果却没法长期预测，这就是混沌。天气没法提前一个月报准，也是这个原因。',
    },
    tex: '\\delta(t)\\approx\\delta_0\\,e^{\\lambda t}',
    hint: { en: 'Drag the pendulum to any angle, then let go.', zh: '按住摆拖到任意角度，再松手。' },
    controls: [
      { type: 'range', key: 'spread', label: { en: 'Difference at the start', zh: '最大相差' }, min: 0.0005, max: 0.15, step: 0.0005, format: v => `${((v * 180) / Math.PI).toFixed(2)}°` },
      { type: 'action', label: { en: 'Let go again', zh: '重新松手' }, call: 'restart' },
    ],
  },
  {
    id: 'honeycomb', scene: honeycomb, size: 'tall', bg: '#1b2fff', ink: '#ffffff', options: both(comb),
    ask: { en: 'Why are honeycombs made of hexagons? Make something my daughter can play with', zh: '为什么蜂巢偏偏是六边形的？给我女儿做个能玩的', from: 'zh', by: 'Claude' },
    title: { en: 'Squeeze round rooms and you get hexagons', zh: '圆房间一挤，就成了六边形' },
    line: { en: 'Drag the bee into the comb and stir it up.', zh: '把小蜜蜂拖进蜂巢，搅一搅。' },
    text: {
      en: 'Press soft round rooms together until the gaps are gone. The walls go straight, mostly six to a room. Triangles, squares and hexagons all fill a floor, but hexagons need the least wax. Mathematicians have proved that no other shape does better. That is the honeycomb theorem.',
      zh: '软软的圆房间挤在一起，缝没了，墙压直了，多半是六条边。正三角形、正方形、正六边形都能铺满，六边形最省蜡。数学家证明：换什么形状也赢不了它。这叫蜂窝定理。',
    },
    hint: { en: 'Press and drag the bee to mess up the rooms.', zh: '按住画面拖动小蜜蜂，把房间挤乱。' },
    controls: [
      { type: 'choice', key: 'shape', label: { en: 'Build the rooms as', zh: '房间盖成什么样' }, options: [['tri', { en: 'Triangles', zh: '三角形' }], ['square', { en: 'Squares', zh: '正方形' }], ['bee', { en: 'Hexagons', zh: '六边形' }]] },
      { type: 'range', key: 'squeeze', label: { en: 'Squeeze', zh: '挤一挤' }, min: 0, max: 1, step: 0.01, start: 1, live: s => s.now, format: v => (v < 0.2 ? { en: 'round', zh: '圆圆的' } : v < 0.7 ? { en: 'touching', zh: '碰上了' } : { en: 'packed', zh: '挤紧了' }) },
      { type: 'action', label: { en: 'Start over', zh: '重新来一遍' }, call: 'again' },
    ],
  },
  {
    id: 'complex', scene: complex, bg: '#23105c', ink: '#ffffff',
    title: { en: 'Coloring complex numbers', zh: '给复数上色' },
    line: { en: 'Drag the dots and the colors swirl around them.', zh: '拖动黑白圆点，颜色会绕着它们转。' },
    text: {
      en: 'The result of a complex function has a direction and a size, too much for ordinary paper, so we use color: hue shows direction, light and dark bands show size. Circle a white dot and the rainbow runs forwards once; the function is zero there. Circle a black dot and it runs backwards; there the function shoots off to infinity.',
      zh: '复数函数的结果有方向也有大小，纸上画不下，就用颜色来画：颜色表示方向，明暗条纹表示大小。绕白点走一圈，彩虹正着走一轮，那里函数等于 0；绕黑点走一圈，彩虹倒着走，那里函数冲向无穷大。',
    },
    tex: 'f(z)=\\dfrac{(z-a_1)(z-a_2)(z-a_3)}{(z-b_1)(z-b_2)}',
    hint: { en: 'Drag any dot.', zh: '拖动任意一个圆点。' },
    controls: [],
  },
  {
    id: 'descent', scene: descent, size: 'big', bg: '#ffd9ec', ink: '#1c1147',
    title: { en: 'How AI rolls downhill', zh: 'AI 就是这样下山的' },
    line: { en: 'Training a model means finding the lowest point of a landscape.', zh: '训练模型，就是在一片地形上找最低点。' },
    text: {
      en: 'Picture how wrong a model is as hills and valleys. Training a neural network means finding the lowest point. No ball can see the whole map; it only feels which way is down, takes a step, and repeats. Step too cautiously and it gets stuck in a small dip. With some momentum, it can roll out again.',
      zh: '把“错得有多离谱”画成高低起伏的地形，训练神经网络就是在上面找最低点。小球看不到全貌，只知道脚下往哪边低，于是朝那边走一步，再走一步。走得太老实，会困在小坑里；带点惯性，就有机会冲出去。',
    },
    tex: '\\theta\\leftarrow\\theta-\\eta\\,\\nabla L(\\theta)',
    hint: { en: 'Tap the ground to drop balls. Drag to turn it.', zh: '点地形，撒一把小球；按住拖动，转着看。' },
    controls: [{
      type: 'choice', key: 'kind', label: { en: 'How they step', zh: '走法' }, options: [
        ['all', { en: 'All three', zh: '一起比' }], ['sgd', { en: 'Slope only (white)', zh: '只看坡度（白）' }],
        ['momentum', { en: 'Momentum (pink)', zh: '带惯性（粉）' }], ['adam', { en: 'Adam (navy)', zh: 'Adam（深蓝）' }],
      ],
    }],
  },
  {
    id: 'slide', scene: slide, bg: '#1b2fff', ink: '#ffffff', options: both(race),
    ask: {
      en: 'hey can you make me something interactive that shows why a curved slide beats a straight one?', zh: '嘿，能不能做个互动的东西，讲讲为什么弯滑梯比直的快？', from: 'en', by: 'Claude',
      more: { en: ' i saw a video about the brachistochrone once and want to show my kid', zh: '我看过一个讲最速降线的视频，想给孩子看看' },
    },
    title: { en: 'The straight slide is shortest, and it loses', zh: '直滑梯最短，却输了' },
    line: { en: 'One marble per slide. Which gets there first?', zh: '一条滑梯一颗弹珠，谁先到？' },
    text: {
      en: 'The curve drops steeply first, so its marble gets fast early and wins on a longer road. Dots mark equal times. Dig too deep and you lose again. The best shape is a cycloid.',
      zh: '弯的滑梯开头更陡，弹珠早早就跑快了，路更长也能赢。滑梯上的黑点隔开相等的时间。挖得太深，又会输。最快的那条叫摆线。',
    },
    hint: { en: 'Drag to bend your own slide, then let go!', zh: '拖出你自己的滑梯，松手开跑！' },
    controls: [
      { type: 'choice', key: 'show', label: { en: 'Slides', zh: '滑梯' }, options: [['lots', { en: 'Lots', zh: '很多条' }], ['two', { en: 'Just two', zh: '只看两条' }]] },
      { type: 'action', label: { en: 'Erase my slide', zh: '擦掉我的滑梯' }, apply: { mine: null } },
    ],
  },
]
