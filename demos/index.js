// The catalog: name, colors, explanation and controls of every animation on the site.
// Text comes in two languages as { en, zh }
import { complex } from './complex.js'
import { descent } from './descent.js'
import { fourier } from './fourier.js'
import { hopf } from './hopf.js'
import { hyperbolic } from './hyperbolic.js'
import { julia } from './julia.js'
import { pendulum } from './pendulum.js'
import { skier } from './skier.js'
import { GOLDEN, sunflower } from './sunflower.js'
import { turing } from './turing.js'

const number = (v, d = 2) => v.toFixed(d).replace('-', '−')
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
    id: 'turing', scene: turing, size: 'wide', bg: '#ffc800', ink: '#1d1208',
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
    id: 'derivative', scene: skier, bg: '#ffffff', ink: '#1d1038',
    options: { en: { label: 'slope' }, zh: { label: '斜率' } },
    page: { en: 'lessons/derivative/index.html', zh: 'lessons/derivative/zh.html' },
    title: { en: 'A derivative is how tilted the snowboard is', zh: '导数就是滑雪板有多斜' },
    line: { en: 'A lesson in six steps. Guess first, then see.', zh: '一堂六步的小课，边玩边猜。' },
  },
]
