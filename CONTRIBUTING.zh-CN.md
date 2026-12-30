<p align="right"><a href="CONTRIBUTING.md">English</a> · <b>中文</b></p>

# 参与贡献

有三种方式可以帮忙：

- **做一个新动画。** 这是项目最需要的，步骤在下面。
- **报告问题。** [开一个 issue](https://github.com/stackloomdev/moving-math/issues/new)，写清楚是哪个动画、什么设备、什么浏览器。手机、Safari 和 Firefox 测得最少，这几处的反馈最有用。
- **把介绍写得更好懂。** 所有文字都在 [`demos/index.js`](demos/index.js) 里，中英文各一份。直接在那里改，然后提 PR。

## 加一个动画

动手之前，先说一声你要做什么，免得和别人做重了。可以在[等人认领的点子](https://github.com/stackloomdev/moving-math/labels/help%20wanted)里挑一个留言，也可以[开一个 issue](https://github.com/stackloomdev/moving-math/issues/new) 说说你自己的点子。标了 `good first issue` 的最容易上手。

**最省事的办法是用 skill。** 先装上：`npx skills add stackloomdev/moving-math`，说出你想看懂的概念，玩一玩做出来的动画，不满意就让它改。喜欢了就说“帮我投稿”，AI 会把 PR 准备好，先给你看过再提交。（Claude 和 Codex 都测试过，Gemini 待测试。）

想自己动手写，就按下面的步骤来。

### 1. 把网站跑起来

先在 GitHub 上 fork 这个仓库，然后：

```sh
git clone https://github.com/你的用户名/moving-math.git
cd moving-math
node serve.mjs
```

打开 http://localhost:4180 就能看到。需要 Node 22 或更新的版本，别的什么都不用装。

### 2. 先让画面动起来

新建 `demos/lissajous.js`，把 [README 里那个完整的例子](README.zh-CN.md#自己做一个)贴进去。

### 3. 放到首页上

打开 `demos/index.js`，在开头引入它：

```js
import { lissajous } from './lissajous.js'
```

再加到 `demos` 列表的最后：

```js
  {
    id: 'lissajous', scene: lissajous, bg: '#ff8a1f', ink: '#1d0f2e',
    title: { en: 'Two swings, one curve', zh: '两个摆动，一条曲线' },
    line: { en: 'One goes left and right, the other up and down.', zh: '一个左右摆，一个上下摆。' },
    text: {
      en: 'A dot swings left and right, and up and down, at the same time. If it swings 3 times one way while it swings 4 times the other, its path closes into a loop. Change either number and you get a new curve.',
      zh: '一个点左右摆动，同时也上下摆动。如果左右摆 3 次的时间里，上下正好摆 4 次，它走过的路就会首尾相接。换掉其中一个数，就是一条新的曲线。',
    },
    tex: 'x=\\sin(at),\\qquad y=\\sin(bt)',
    controls: [
      { type: 'range', key: 'a', label: { en: 'Left and right', zh: '左右' }, min: 1, max: 9, step: 1, format: v => `${v}` },
      { type: 'range', key: 'b', label: { en: 'Up and down', zh: '上下' }, min: 1, max: 9, step: 1, format: v => `${v}` },
    ],
  },
```

刷新页面，拉到最下面就能看到它。打开 http://localhost:4180/#lissajous 是全屏，带介绍和滑块。

| 字段 | 作用 |
| --- | --- |
| `title`、`line` | 首页上的标题和一句话介绍 |
| `text`、`tex` | 全屏时的讲解和公式，公式用 [KaTeX](https://katex.org/docs/supported) 的写法 |
| `hint` | 一句提示，告诉大家可以拖哪里、点哪里，中英文都要写。可以不填 |
| `controls` | 每一项是滑块 `range`、选项 `choice` 或按钮 `action`，写法参考文件里的其他动画 |
| `bg`、`ink` | 背景色和文字颜色 |
| `fade` | 写 `true`，画面靠近文字的那一边会慢慢融进背景。适合会被边缘切断的画面 |
| `ask` | 如果是 AI 做的，写下你当时的原话：`{ en, zh, from, by }`，`from` 是你说的那种语言，`by` 是哪个 AI 做的。网站会把它放进对话气泡 |
| `size` | 不用填。首页最后可能会空出一块，合并时我们来调整大小 |

每个动画还有一个给搜索引擎看的单独页面。这一步不用管，合并时由我们来加。

### 4. 改成你自己的

给文件换个名字，开始画你真正想做的。`create` 会拿到这些：

| 拿到的 | 是什么 |
| --- | --- |
| `canvas` | 画布，用 2D 或 WebGL2 都行 |
| `state` | 当前的设置：你写的 `defaults`，加上滑块改过的值 |
| `view` | `w` 和 `h` 是画布的宽高（CSS 像素），`dpr` 用来适配高清屏，`t` 是已经播放的秒数 |
| `pointer` | `x`、`y`、`over`（鼠标在上面）、`down`（按住了），还有 `hands`：现在能不能拖，在首页上是 false |

它要返回这些，只有 `frame` 必须写：

| 返回的 | 什么时候运行 |
| --- | --- |
| `frame(dt)` | 每一帧，`dt` 是离上一帧过了多少秒 |
| `resize()` | 尺寸变了之后 |
| `set(patch)` | 设置改了之后，`patch` 里只有改动的那几项 |
| `press()`、`release()` | 手指或鼠标按下、松开的时候 |

WebGL 画布离开屏幕久了，可能会被手机关掉。等它再出现时，`create` 会重新运行一次，所以想记住的东西要放进 `state`。

想看完整的动画怎么写，2D 的可以读 [`demos/sunflower.js`](demos/sunflower.js)，WebGL 的可以读 [`demos/julia.js`](demos/julia.js)。

### 5. 检查一遍，提交

```sh
node test.mjs
```

再把窗口拉到手机那么窄看一眼。没问题就提 PR，附上一张截图或一小段录屏，并说明数学原理是从哪里来的。每个 PR 只放一个动画。

## 什么样的动画算好

- **能让人停下来看。** 没人碰它的时候，它自己就在动，而且好看。
- **能上手玩。** 拖一下、点一下或者拉动滑块，画面马上有变化。
- **数学是对的。** 能用数字验证的，就在你的文件里导出一组 `facts`，写法参考 [`demos/slide.js`](demos/slide.js)。`node test.mjs` 会逐条检查。
- **实时计算，一个文件写完。** 不用视频，也不依赖别的库。几个动画都要用的小工具才放进 `lib/`。
- **跑得流畅。** 所有动画都在同一个页面上。除非每个像素都要单独计算，否则用 2D 画布就好；很吃显卡的，在 `defaults` 旁边写上 `heavy: true`。
- **好奇的十二岁孩子也看得懂。** 如果你只会写其中一种语言，就把同样的文字填进两处，在 PR 里说一声，我们来翻译。

## 合并一个动画

维护者合并时：在 [`seo/topics.mjs`](seo/topics.mjs) 里写好它的介绍，选一个能把首页铺满的 `size`，再运行

```sh
node seo/generate.mjs
node --test seo/pages.test.mjs
node media/record.mjs lissajous   # 录一段放进 README 的动图，需要 ffmpeg
```

改了 `index.html` 也要运行前两条，因为其他页面都是由它生成的。改了 `lib/` 里的文件，或者 skill 自带的那几个动画，要运行 `node skills/sync.mjs`。

## 许可证

你提交的内容会和项目一样，以 [MIT 许可证](LICENSE)发布。
