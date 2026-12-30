# The scene file

One file exports three things: the animation, the words around it, and the facts behind it.

```js
import { ramp } from '../lib/gl.js' // the drawing helpers. Write it exactly like this wherever your file is: the packer puts them in

export const scene = {
  defaults: { dice: 2 }, // everything a visitor can change
  create({ canvas, state, view, pointer }) {
    const x = canvas.getContext('2d')
    return {
      frame(dt) {
        x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0) // from here on, measure in CSS pixels
        x.clearRect(0, 0, view.w, view.h)
        // draw
      },
    }
  },
}

export const page = {
  bg: '#e8301c', ink: '#ffffff', // the color of the whole page, and of its text and controls
  title: '…', line: '…', text: '…', hint: '…',
  tex: '\\mu=\\tfrac{7}{2}\\,n',
  controls: [
    { type: 'range', key: 'dice', label: 'Dice in one throw', min: 1, max: 12, step: 1, format: v => `${v}` },
    { type: 'choice', key: 'color', label: 'Color', options: [['sum', 'By the sum'], ['first', 'By the first die']] },
    { type: 'action', label: 'Throw again', call: 'restart' }, // calls restart() on what create returned
    { type: 'action', label: 'Back to two', apply: { dice: 2 } }, // changes settings
  ],
}

export const facts = [
  ['two dice show a seven once in six throws', () => Math.abs(chance(2, 7) - 1 / 6) < 1e-12],
]
```

Nothing else can be imported. Three controls are plenty. If the picture already answers the hand, one is often enough.

Controls always show the current value in `state`, whoever changed it. More that `page` understands:

- `live: s => s.now` and `start: 137.5` on a range: while the setting is `null`, the slider shows what the autopilot is doing. Put that value into `state` in every frame
- `readout: s => s.thrown + ' throws so far'`: a few words after the hint that keep up with the picture. Good for a number people want to follow. `format` gets the state as well: `(v, s) => …`
- `options`: settings that differ from `defaults`, for example other words in another language: `{ en: { word: 'hello' }, zh: { word: '你好' } }`
- `{ type: 'text', label, placeholder, max: 12, apply: v => ({ words: [v] }) }`: a field to type in. Wait for `state.ready` before you measure letters, that is when the fonts are there
- `fade: true`: where the picture meets the text there is no visible border, so something cut off there looks broken. This lets it sink into the ground instead. It takes up 60 pixels on that side, so keep words and numbers out of them

This is the `page` that belongs to `demos/sunflower.js`. The angle starts as `null`, so the flower sways on its own and the slider goes along:

```js
export const page = {
  bg: '#14603a', ink: '#ffe98a',
  title: 'Miss the angle and the flower falls apart',
  line: 'Half a degree decides between a sunflower and a wheel of spokes.',
  text: 'Every new seed turns by the same angle. At 137.5° they pack evenly and no space is wasted. Half a degree off, and the head splits into spokes. The angle comes from the golden ratio, the number that is hardest to write as a fraction.',
  tex: '\\theta_n=n\\cdot 137.5^\\circ,\\qquad r_n=\\sqrt{n}',
  controls: [
    { type: 'range', key: 'angle', label: 'Turn per seed', min: 130, max: 145, step: 0.01, start: GOLDEN, live: s => s.now, format: v => `${v.toFixed(2)}°` },
    { type: 'action', label: 'Back to the golden angle', apply: { angle: GOLDEN } },
  ],
}
```

## What create gets and gives back

| It gets | |
| --- | --- |
| `canvas` | Yours to draw on, 2D or WebGL2. It is transparent, so the page color shows through |
| `state` | The settings: `defaults`, changed by the controls. Anything else you put there is kept too |
| `view` | `w` and `h` in CSS pixels, `dpr` for sharp screens, `t` seconds played so far |
| `pointer` | `x`, `y` in CSS pixels, `over`, `down`. `hands` is true when the picture may be dragged. In small previews it is false, and hovering is all there is |
| `wake(seconds)` | Only for things that arrive late, such as letters or the result of a worker. Call it when they are there, and people who turned animations off get a finished picture too |

| It returns | |
| --- | --- |
| `frame(dt)` | Draw one frame, `dt` seconds after the last. Never more than 0.05 |
| `resize()` | The size changed. Optional |
| `set(patch)` | A setting changed. Optional, and not called for changes made before the first frame, so read `state` in every frame instead of keeping your own copy |
| `press()`, `release()` | The hand went down or up. Optional |

The player does the rest: sharp pixels, resizing, the frame loop, pausing off screen, and a finished still picture for people who turned animations off. That still is your animation after four seconds, so make sure it is a good moment.

## Drawing helpers in lib/gl.js

```js
const color = ramp(['#ff5a5f', '#ffb13d', '#3fb7ff'])  // t from 0 to 1 → [r, g, b], each 0 to 1. ramp(list, true) loops
rgb('#ffb13d')                                         // → [1, 0.69, 0.24]
const css = ([r, g, b], a = 1) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`  // write this one yourself when you need it

const gl = glContext(canvas)                    // opaque, so paint the background yourself. { alpha: true } lets the page show through, { antialias: true } for meshes
const draw = fullscreen(gl, FRAGMENT)           // a shader for every pixel: draw({ u_res: [canvas.width, canvas.height], u_time: view.t })
const use = program(gl, VERTEX, FRAGMENT)       // your own geometry: use({ u_view: matrix }), then gl.drawArrays(…)
rampTexture(gl, ['#ff5a5f', '#ffb13d'], true)   // the same gradients in a shader: texture(u_ramp, vec2(t, .5)).rgb
orbit(view.w / view.h, { yaw, pitch, dist: 6 }) // a camera around the origin → a mat4 for u_view
flat(view.w, view.h)                            // no camera: x and y in CSS pixels, as on a 2D canvas → also a mat4
const balls = marbles(gl)                       // thousands of glossy balls in one call, see below
```

**Ten thousand lit balls**, flat or in 3D, at 60 frames a second:

```js
import { flat, glContext, marbles, ramp, rgb } from '../lib/gl.js'

create({ canvas, view }) {
  const gl = glContext(canvas), balls = marbles(gl), color = ramp(['#ff5a5f', '#ffb13d', '#3fb7ff'])
  const data = new Float32Array(10000 * 8) // for each ball: x, y, z, radius, red, green, blue, opacity
  for (let i = 0; i < 10000; i++) data.set([Math.random() * view.w, Math.random() * view.h, i / 100, 3 + Math.random() * 6, ...color(i / 10000), 1], i * 8)
  return {
    frame(dt) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(...rgb('#1b2fff'), 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      for (let i = 0; i < 10000; i++) data[i * 8 + 1] = (data[i * 8 + 1] + 40 * dt) % view.h // move them
      balls(flat(view.w, view.h), data)
    },
  }
}
```

Other things in the same picture, such as digits, a ground or a shadow, go on with your own `program`, or on a 2D canvas used as a texture.

`ramp` blends in OKLab, so the colors in between stay vivid. An ordinary HSL rainbow looks cheap next to it.

Write shaders without the `#version` and `precision` lines, they are added for you. Name the output `out vec4 o`. Pass arrays of vectors flat. Call `gl.viewport(0, 0, canvas.width, canvas.height)` in every frame, because the size can change.

## What costs the most time

- **Measure everything from `Math.min(view.w, view.h)`.** The stage is wide on a laptop and nearly square on a phone.
- **The first frame counts.** Start in the middle of the action, or run a simulation ahead inside `create`. Nobody waits for an empty stage to fill.
- **Ease, never jump.** A slider can leap from one end to the other. Keep the value you draw separate and pull it along: `now += (goal - now) * (1 - Math.exp(-dt * 6))`.
- **Give it an autopilot.** Left alone, it should tour its interesting range slowly and visit the cliff early. The hand takes over at once, and a few seconds after it lets go the tour picks up from there, unless people have built something of their own. That stays until they are done with it, and so does a slider they set. To let a slider follow the tour, start the setting as `null` and give its control `start` and `live`, as `sunflower.js` does.
- **No dead time.** If it runs in rounds, start the next one within a second of the last. A stage where nothing happens reads as broken.
- **Simulate in fixed steps.** Collect `dt` and advance in equal small steps, or the physics depends on the screen.
- **`create` can run more than once.** Browsers switch off a canvas that has been out of sight. Keep what should survive in `state`.
- **Thousands of pieces on a 2D canvas**: paint one shaded piece on a small canvas and stamp it with `drawImage`, as `sunflower.js` does. That is good for about 3,000 pieces a frame. For more, use `marbles`, or points and instances of your own in WebGL. Digits and letters are the same story: `fillText` at many different sizes is slow, so stamp them.
- **Heavy shaders**: write `heavy: true` and `maxDpr: 1.5` next to `defaults`, and the player lowers the resolution on slow machines.
- **Grabbing things in 3D**: put each handle through the same camera to find where it is on the screen, and pick the one nearest to the pointer. For words in a WebGL scene, draw them on a small 2D canvas and use it as a texture.
- **Make canvases inside `create`**, not at the top of the file.
- No libraries, no images and nothing from the network. The page has to work on a plane.
