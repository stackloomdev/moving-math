<p align="right"><a href="README.md">English</a> · <b>中文</b></p>

<a href="https://moving-math.pjstack.dev/zh/">
  <img src="media/hero-zh.avif" width="100%" alt="说一句话，AI 就能做出这样的动画。气泡里打出一个问题，颜色铺满整个画面，答案变成会动的图：彩球拼成的彩虹、不断爆掉的气球墙、一盘珠子、一圈圈数字">
</a>

<h3 align="center">说一句话，AI 就能做出这样的数学动画，还能上手玩</h3>

```sh
npx skills add stackloomdev/moving-math
```

```text
/moving-math 为什么彩虹是弯的？
```

你会拿到一个网页文件，双击就能打开。可以上手拖，可以拨滑块，也可以直接发给学生。

**目前只用 Claude 测试过**，Codex 和 Gemini 的模型还没有测试。如果你试了，欢迎[告诉我们效果怎么样](https://github.com/stackloomdev/moving-math/issues/new)。需要 Node 22 或更新的版本，还要有 Chrome、Chromium 或 Edge，AI 才能看到自己做的画面。

<h3 align="center"><a href="https://moving-math.pjstack.dev/zh/">点开就能玩 →</a></h3>

## 每个都只用了一句话

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#rainbow"><img src="media/rainbow.avif" width="100%" alt="彩球拼成的彩虹。镜头绕到侧面，它变成一个圆锥，锥尖在一个小人的眼睛里"></a>
      <i>“为什么彩虹是弯的？用动画给我讲明白”</i><br>
      <b>彩虹是个圆锥，锥尖在你眼睛里</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#birthday"><img src="media/birthday.avif" width="100%" alt="几百个气球接连爆掉，后面的数字一直数到 23"></a>
      <i>“用动画讲讲生日悖论”</i><br>
      <b>23 个人，一半机会撞生日</b>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#pagerank"><img src="media/pagerank.avif" width="100%" alt="一股股弹珠在网页之间跳，最粗的那股转向另一个网页，那里立刻堆起高塔"></a>
      <i>“我教计算机入门课。做个学生能玩的东西，讲讲 PageRank 怎么判断网页重不重要”</i>（原话是英文）<br>
      <b>大人物推荐一次，胜过小人物十次</b>
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#primes"><img src="media/primes.avif" width="100%" alt="标着数字的球绕成螺旋，拧着拧着，黑色的质数全部站进 8 条直线"></a>
      <i>“质数到底有没有规律？想做个能玩的动画给学生看”</i><br>
      <b>拧到 30，质数突然排好了队</b>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#eigenvectors"><img src="media/eigenvectors.avif" width="100%" alt="一盘发光的珠子被矩阵拉伸，只有两条白色珠链方向不变"></a>
      <i>“特征向量到底长什么样？给我做个能玩的动画，我在学线性代数，看来看去全是公式”</i>（原话是英文）<br>
      <b>特征向量，怎么推都不转向</b>
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#slide"><img src="media/slide.avif" width="100%" alt="41 颗弹珠从 41 条滑梯上比赛，弯的那条黄色滑梯赢了"></a>
      <i>“嘿，能不能做个互动的东西，讲讲为什么弯滑梯比直的快？我看过一个讲最速降线的视频，想给孩子看看”</i>（原话是英文）<br>
      <b>直滑梯最短，却输了</b>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#honeycomb"><img src="media/honeycomb.avif" width="100%" alt="金色的圆房间挤成六边形，一只蜜蜂又把它们搅乱"></a>
      <i>“为什么蜂巢偏偏是六边形的？给我女儿做个能玩的”</i><br>
      <b>圆房间一挤，就成了六边形</b>
    </td>
    <td valign="top">
      <a href="CONTRIBUTING.zh-CN.md"><img src="media/yours-zh.svg" width="100%" alt="一个空的对话气泡，光标在闪"></a>
      <b>下一个是你的</b><br>
      一句话就够了，做好了<a href="CONTRIBUTING.zh-CN.md">投稿给我们</a>。
    </td>
  </tr>
</table>

引号里就是我们对动画提的全部要求（原文或译文）。动手的 Claude 都没见过这个项目，只有这个 skill，每个做了 4 到 42 分钟。之后我们翻译、删减了文字，做了两处小修正。

## 这 10 个是标杆

它们最先做出来。skill 的风格是从它们身上学的，AI 做的每一个，都要拿来和它们比。

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#fourier"><img src="media/fourier.avif" width="100%" alt="一串串旋转的圆描出 Euler 的轮廓"></a>
      <b>圆，写出你的名字</b><br>
      输入任何字，一群旋转的圆会把它描出来。
    </td>
    <td width="33%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#pendulum"><img src="media/pendulum.avif" width="100%" alt="几千个摆像彩色丝绸一样展开，然后散掉"></a>
      <b>差之毫厘</b><br>
      几千个双摆同时松手，起点几乎一模一样。
    </td>
    <td width="33%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#hopf"><img src="media/hopf.avif" width="100%" alt="两两相扣的彩色圆环不停翻卷"></a>
      <b>四维球面的影子</b><br>
      无数个圆两两相扣，却从不相碰。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#julia"><img src="media/julia.avif" width="100%" alt="正在变形的朱利亚集"></a>
      <b>动一点，全都变</b><br>
      朱利亚集：挪动一个数，整幅图案跟着重来。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#descent"><img src="media/descent.avif" width="100%" alt="小球在彩色的立体地形上往下滚"></a>
      <b>AI 就是这样下山的</b><br>
      训练模型，就是在一片地形上找最低点。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#sunflower"><img src="media/sunflower.avif" width="100%" alt="角度偏离 137.5 度时，向日葵散开"></a>
      <b>向日葵的 137.5°</b><br>
      角度只偏一点点，整朵花就散开了。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#complex"><img src="media/complex.avif" width="100%" alt="彩虹色绕着黑白圆点旋转"></a>
      <b>给复数上色</b><br>
      拖动黑白圆点，颜色会绕着它们转。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#turing"><img src="media/turing.avif" width="100%" alt="黄色底上，黑亮的斑点不断长大、分裂"></a>
      <b>豹纹是算出来的</b><br>
      两种物质边扩散边反应，花纹自己长出来。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#hyperbolic"><img src="media/hyperbolic.avif" width="100%" alt="越靠边越小的圆盘拼花"></a>
      <b>走不到边的圆盘</b><br>
      每一块都一样大，只是越远看着越小。
    </td>
  </tr>
</table>

还有一堂六步的小课：[导数就是滑雪板有多斜](https://moving-math.pjstack.dev/zh/#derivative)。

网站上的每一帧都在浏览器里实时算出来。动画不需要框架，不用打包，也不依赖别的库。

## 放进你自己的网页

可以让 skill 来做：`/moving-math 把向日葵放到我网页的最上面`。想自己动手，就把这段贴进任何 HTML 文件：

```html
<div id="flower" style="height: 480px"></div>

<script type="module">
  import { play } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/lib/play.js'
  import { sunflower } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/demos/sunflower.js'

  const demo = play(sunflower, document.querySelector('#flower'), { angle: 137.5 })

  // 播放时随时可以改
  demo.set({ angle: 138.4 })
</script>
```

也可以把 `lib/` 和你喜欢的那个动画复制到项目里，每个动画就是一个文件。

| 动画 | 可以调什么 |
| --- | --- |
| `rainbow` | `high`（0 到 1），按住拖动可以绕着走 |
| `birthday` | `people`（1 到 80）、`rule`（`any`、`me`）、`words` |
| `pagerank` | `bored`（0 到 1），按住一股弹珠可以拖到别的网页 |
| `primes` | `turn`（6 到 60）、`lit`（`primes`、`random`） |
| `eigenvectors` | `m`（矩阵，比如 `[0, -1, 1, 0]`）、`words` |
| `slide` | `show`（`lots`、`two`）、`words`，按住可以拖出自己的滑梯 |
| `honeycomb` | `shape`（`tri`、`square`、`bee`）、`squeeze`（0 到 1）、`words` |
| `fourier` | `words`、`circles`、`font`、`paper`、`ink` |
| `pendulum` | `spread`、`angle` |
| `hopf` | `open`、`speed`、`back` |
| `julia` | 按住拖动，改变 c |
| `descent` | `kind`（`all`、`sgd`、`momentum`、`adam`）、`sky` |
| `sunflower` | `angle`、`seeds`、`petals`、`label`、`ground` |
| `complex` | 拖动圆点 |
| `turing` | `recipe`（`leopard`、`maze`、`coral`、`spots`、`holes`）、`ground`、`ink` |
| `hyperbolic` | `tiling` （比如 `'7,3'` 或 `'5,4'`）、`colors` |

<details>
<summary><b>在 React 里用</b></summary>

```jsx
import { useEffect, useRef } from 'react'
import { play } from './moving-math/lib/play.js'

export function Demo({ scene, options, height = 480 }) {
  const box = useRef(null)
  useEffect(() => {
    const demo = play(scene, box.current, options)
    return () => demo.stop()
  }, [scene])
  return <div ref={box} style={{ height }} />
}
```

</details>

## 自己做一个

用 skill 最省事。想自己写，下面就是一个完整的动画：

```js
export const lissajous = {
  defaults: { a: 3, b: 4 },
  create({ canvas, state, view }) {
    const x = canvas.getContext('2d')
    return {
      frame() {
        x.setTransform(view.dpr, 0, 0, view.dpr, view.w * view.dpr / 2, view.h * view.dpr / 2)
        x.clearRect(-view.w, -view.h, view.w * 2, view.h * 2)
        x.beginPath()
        for (let t = 0; t < 6.3; t += 0.01) {
          x.lineTo(Math.sin(state.a * t + view.t) * view.w * 0.4, Math.sin(state.b * t) * view.h * 0.4)
        }
        x.stroke()
      },
    }
  },
}
```

其余的交给 `play`：高清显示、尺寸变化、动画循环、滚出屏幕时暂停，用户关掉了动态效果时也会停住。加上 `heavy: true`，机器慢时还会自动降低清晰度。想用 WebGL，[`lib/gl.js`](lib/gl.js) 里有着色器、渐变色和 3D 镜头的小工具。

## 在本地运行

```sh
node serve.mjs   # http://localhost:4180
node test.mjs    # 检查数学对不对：双摆的能量守不守恒，圆能不能画回原来的轮廓
```

只需要 Node 22 或更新的版本。唯一的例外是 [`lessons/derivative`](lessons/derivative) 里的导数课，它用 React 和 [Mafs](https://mafs.dev) 写成。要改它，先在那个文件夹里运行 `npm install`，再运行 `node build.mjs`。

## 参与贡献

**非常欢迎投稿新动画。** 最好的那种，是让人先停下来看，看完才发现是数学。可以从这些点子里挑一个：[高尔顿板](https://github.com/stackloomdev/moving-math/issues/6)、[沃罗诺伊图](https://github.com/stackloomdev/moving-math/issues/5)、[热量在金属里扩散](https://github.com/stackloomdev/moving-math/issues/4)、[彭罗斯拼图](https://github.com/stackloomdev/moving-math/issues/3)、[黎曼 ζ 函数](https://github.com/stackloomdev/moving-math/issues/2)、[肥皂膜](https://github.com/stackloomdev/moving-math/issues/1)。

从新建文件到放上官网，每一步都写在[贡献指南](CONTRIBUTING.zh-CN.md)里。也可以让 skill 帮你整理成 PR。发现哪里坏了，或者哪段讲得不清楚，欢迎[开一个 issue](https://github.com/stackloomdev/moving-math/issues/new)。

## 许可证

[MIT](LICENSE)。网站上的公式用 [KaTeX](https://katex.org) 排版，它也是 MIT 许可证。
