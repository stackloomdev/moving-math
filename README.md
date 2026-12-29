<p align="right"><b>English</b> · <a href="README.zh-CN.md">中文</a></p>

<a href="https://moving-math.pjstack.dev/">
  <img src="media/hero.webp" width="100%" alt="The words Moving Math. Over a hundred thousand points gather into a knot in front of them, burst apart, and form the next shape while the whole page changes color.">
</a>

<h3 align="center">Ten pieces of math you can play with</h3>

<p align="center">
  Every frame is computed live in your browser. None of it is video.<br>
  The animations need no framework, no build step and no other packages.
</p>

<h3 align="center"><a href="https://moving-math.pjstack.dev/">Play with it →</a></h3>

<br>

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/#fourier"><img src="media/fourier.webp" width="100%" alt="Chains of spinning circles tracing the outline of the word Euler"></a>
      <b>Circles write your name</b><br>
      Type anything. A crowd of spinning circles will draw it.
    </td>
    <td width="50%" valign="top">
      <a href="https://moving-math.pjstack.dev/#pendulum"><img src="media/pendulum.webp" width="100%" alt="Thousands of pendulums unfolding like colored silk, then scattering"></a>
      <b>Almost the same start</b><br>
      Thousands of double pendulums, all let go at once.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#hopf"><img src="media/hopf.webp" width="100%" alt="Rainbow-colored rings, all linked, folding over each other"></a>
      <b>The shadow of a 4D sphere</b><br>
      Endless circles, every two linked, none touching.
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#julia"><img src="media/julia.webp" width="100%" alt="A Julia set changing shape"></a>
      <b>Nudge one number</b><br>
      And the whole picture rearranges itself.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#descent"><img src="media/descent.webp" width="100%" alt="Balls rolling down a colorful 3D landscape"></a>
      <b>How AI rolls downhill</b><br>
      Training a model means finding the lowest point of a landscape.
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#sunflower"><img src="media/sunflower.webp" width="100%" alt="A sunflower falling apart as its angle drifts away from 137.5 degrees"></a>
      <b>Why sunflowers turn 137.5°</b><br>
      Miss the angle by a hair and the flower falls apart.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#complex"><img src="media/complex.webp" width="100%" alt="Rainbow colors swirling around black and white dots"></a>
      <b>Coloring complex numbers</b><br>
      Drag the dots and the colors swirl around them.
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#turing"><img src="media/turing.webp" width="100%" alt="Glossy black spots growing and splitting on yellow"></a>
      <b>How the leopard got its spots</b><br>
      Two chemicals spread and react. The pattern draws itself.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#hyperbolic"><img src="media/hyperbolic.webp" width="100%" alt="A disk of tiles that shrink towards the rim"></a>
      <b>You can’t reach the edge</b><br>
      Every tile is the same size. They only look smaller far away.
    </td>
    <td valign="top">
      <a href="https://moving-math.pjstack.dev/#derivative"><img src="media/derivative.webp" width="100%" alt="A snowboarder on a hill with the slope shown as a number"></a>
      <b>A derivative is how tilted the snowboard is</b><br>
      A lesson in six steps. Guess first, then see.
    </td>
  </tr>
</table>

## Put one on your page

Paste this into any HTML file. There is nothing to install.

```html
<div id="flower" style="height: 480px"></div>

<script type="module">
  import { play } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/lib/play.js'
  import { sunflower } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/demos/sunflower.js'

  const demo = play(sunflower, document.querySelector('#flower'), { angle: 137.5 })

  // Change anything while it runs
  demo.set({ angle: 138.4 })
</script>
```

Or copy `lib/` and the demo you like into your project. Each demo is one file.

| Demo | Things you can set |
| --- | --- |
| `fourier` | `words`, `circles`, `font`, `paper`, `ink` |
| `pendulum` | `spread`, `angle` |
| `hopf` | `open`, `speed`, `back` |
| `julia` | drag to move c |
| `descent` | `kind` (`all`, `sgd`, `momentum`, `adam`), `sky` |
| `sunflower` | `angle`, `seeds`, `petals`, `label`, `ground` |
| `complex` | drag the dots |
| `turing` | `recipe` (`leopard`, `maze`, `coral`, `spots`, `holes`), `ground`, `ink` |
| `hyperbolic` | `tiling` (such as `'7,3'` or `'5,4'`), `colors` |

<details>
<summary><b>In React</b></summary>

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

## Make your own

This is a complete demo:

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

`play` handles the rest: sharp pixels, resizing, the frame loop, pausing when scrolled out of view, and holding still for people who turned animations off. Mark a demo `heavy: true` and it also lowers the resolution on slow machines. For WebGL, [`lib/gl.js`](lib/gl.js) has short helpers for shaders, gradients and a 3D camera.

## Run it locally

```sh
node serve.mjs   # http://localhost:4180
node test.mjs    # checks the math: does the pendulum keep its energy, do the circles redraw the outline
```

You need Node 22 or newer, and nothing else. The one exception is the derivative lesson in [`lessons/derivative`](lessons/derivative), which is built with React and [Mafs](https://mafs.dev). To change it, run `npm install` and `node build.mjs` in that folder.

## Contribute

**New demos are very welcome.** The best ones make people stop scrolling before they notice it is math. Some ideas to start from: [the Galton board](https://github.com/stackloomdev/moving-math/issues/6), [Voronoi cells](https://github.com/stackloomdev/moving-math/issues/5), [heat spreading through metal](https://github.com/stackloomdev/moving-math/issues/4), [Penrose tiling](https://github.com/stackloomdev/moving-math/issues/3), [the Riemann zeta function](https://github.com/stackloomdev/moving-math/issues/2), [soap films](https://github.com/stackloomdev/moving-math/issues/1).

[CONTRIBUTING.md](CONTRIBUTING.md) takes you from an empty file to a demo on the site. If something is broken or hard to follow, [open an issue](https://github.com/stackloomdev/moving-math/issues/new).

## License

[MIT](LICENSE). Formulas on the site are set in [KaTeX](https://katex.org), also MIT.
