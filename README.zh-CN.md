<p align="right"><a href="README.md">English</a> · <b>中文</b></p>

<a href="https://moving-math.pjstack.dev/zh/">
  <img src="media/hero.webp" width="100%" alt="大字 Moving Math，前面有十几万个点聚成一个结，炸开后再聚成下一个形状，整屏颜色跟着变">
</a>

<h3 align="center">会动的数学：10 个能上手玩的数学动画</h3>

<p align="center">
  每一帧都在浏览器里实时算出来，没有一段是视频。<br>
  不需要框架，不用打包，也不依赖别的库。
</p>

<h3 align="center"><a href="https://moving-math.pjstack.dev/zh/">点开就能玩 →</a></h3>

<br>

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#fourier"><img src="media/fourier.webp" width="100%" alt="一串串旋转的圆描出 Euler 的轮廓"></a>
      <b>圆，写出你的名字</b><br>
      输入任何字，一群旋转的圆会把它描出来。
    </td>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#pendulum"><img src="media/pendulum.webp" width="100%" alt="几千个摆像彩色丝绸一样展开，然后散掉"></a>
      <b>差之毫厘</b><br>
      几千个双摆同时松手，起点几乎一模一样。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#hopf"><img src="media/hopf.webp" width="100%" alt="两两相扣的彩色圆环不停翻卷"></a>
      <b>四维球面的影子</b><br>
      无数个圆两两相扣，却从不相碰。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#julia"><img src="media/julia.webp" width="100%" alt="正在变形的朱利亚集"></a>
      <b>动一点，全都变</b><br>
      朱利亚集：挪动一个数，整幅图案跟着重来。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#descent"><img src="media/descent.webp" width="100%" alt="小球在彩色的立体地形上往下滚"></a>
      <b>AI 就是这样下山的</b><br>
      训练模型，就是在一片地形上找最低点。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#sunflower"><img src="media/sunflower.webp" width="100%" alt="角度偏离 137.5 度时，向日葵散开"></a>
      <b>向日葵的 137.5°</b><br>
      角度只偏一点点，整朵花就散开了。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#complex"><img src="media/complex.webp" width="100%" alt="彩虹色绕着黑白圆点旋转"></a>
      <b>给复数上色</b><br>
      拖动黑白圆点，颜色会绕着它们转。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#turing"><img src="media/turing.webp" width="100%" alt="黄色底上，黑亮的斑点不断长大、分裂"></a>
      <b>豹纹是算出来的</b><br>
      两种物质边扩散边反应，花纹自己长出来。
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#hyperbolic"><img src="media/hyperbolic.webp" width="100%" alt="越靠边越小的圆盘拼花"></a>
      <b>走不到边的圆盘</b><br>
      每一块都一样大，只是越远看着越小。
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/zh/#derivative"><img src="media/derivative.webp" width="100%" alt="滑雪的人在雪坡上，旁边标着斜率"></a>
      <b>导数就是滑雪板有多斜</b><br>
      一堂六步的小课，边玩边猜。
    </td>
  </tr>
</table>

## 放进你自己的网页

把这段贴进任何 HTML 文件就行，什么都不用装。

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

下面就是一个完整的动画：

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

从新建文件到放上官网，每一步都写在[贡献指南](CONTRIBUTING.zh-CN.md)里。发现哪里坏了，或者哪段讲得不清楚，欢迎[开一个 issue](https://github.com/stackloomdev/moving-math/issues/new)。

## 许可证

[MIT](LICENSE)。网站上的公式用 [KaTeX](https://katex.org) 排版，它也是 MIT 许可证。
