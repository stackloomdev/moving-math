<p align="right"><b>English</b> · <a href="CONTRIBUTING.zh-CN.md">中文</a></p>

# Contributing

There are three good ways to help:

- **Make a new demo.** This is what the project needs most. The steps are below.
- **Report a problem.** [Open an issue](https://github.com/stackloomdev/moving-math/issues/new) and say which demo, which device and which browser. Phones, Safari and Firefox have been tested the least, so reports from those help the most.
- **Make an explanation clearer.** All the words are in [`demos/index.js`](demos/index.js), in English and Chinese. Change them there and send a pull request.

## Add a demo

Before you start, say what you are making, so nobody else begins the same one. Leave a comment on one of the [ideas waiting for someone](https://github.com/stackloomdev/moving-math/labels/help%20wanted), or [open an issue](https://github.com/stackloomdev/moving-math/issues/new) with your own. The ones marked `good first issue` are the easiest to begin with.

**The easy way is the skill.** Install it with `npx skills add stackloomdev/moving-math`, say what you want to see, play with what you get and ask for changes. Once you like it, say “send it to the gallery”. Your AI prepares the pull request and shows it to you before anything is sent. (Tested with Claude and Codex, not yet with Gemini.)

To write one by hand, follow these steps.

### 1. Get the site running

Fork this repository on GitHub, then:

```sh
git clone https://github.com/YOUR-NAME/moving-math.git
cd moving-math
node serve.mjs
```

Open http://localhost:4180. You need Node 22 or newer, and there is nothing to install.

### 2. Get something moving

Create `demos/lissajous.js` and paste in the [complete example from the README](README.md#make-your-own).

### 3. Put it on the wall

In `demos/index.js`, import it at the top:

```js
import { lissajous } from './lissajous.js'
```

Then add it to the end of the `demos` list:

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

Reload the page and scroll to the end to see it on the wall. http://localhost:4180/#lissajous opens it full screen, with the explanation and the sliders.

| Field | What it does |
| --- | --- |
| `title`, `line` | The words on the wall |
| `text`, `tex` | The explanation and the formula, shown full screen. `tex` is written in [KaTeX](https://katex.org/docs/supported) |
| `hint` | One line that tells people what to drag or tap, in both languages. Optional |
| `controls` | Each one is a `range`, a `choice` or an `action` button. The other demos in the file show how to write them |
| `bg`, `ink` | Background and text color |
| `fade` | `true` lets the picture fade into the ground where it meets the words. Good for things that would be cut off there |
| `ask` | If an AI made it: what you told it, word for word, as `{ en, zh, from, by }`. `from` is the language you used, `by` is the AI. The site shows it in a speech bubble |
| `size` | Leave it out. The wall may end in a gap for now, and we will fit the sizes when we merge |

Every demo also has a page of its own for search engines. Leave that one to us, we add it when we merge.

### 4. Make it your own

Rename the file and draw what you came for. `create` is handed these:

| It gets | What that is |
| --- | --- |
| `canvas` | Yours to draw on, in 2D or WebGL2 |
| `state` | The current settings: your `defaults`, plus anything a slider has changed |
| `view` | `w` and `h` in CSS pixels, `dpr` for sharp screens, and `t`, the seconds played so far |
| `pointer` | `x`, `y`, `over`, `down`, and `hands`, which is true when the demo may be dragged. On the wall it is false |

It returns these. Only `frame` is required:

| It returns | When that runs |
| --- | --- |
| `frame(dt)` | On every frame. `dt` is the number of seconds since the last one |
| `resize()` | After the size changes |
| `set(patch)` | After a setting changes. `patch` holds only what changed |
| `press()`, `release()` | When a finger or the mouse button goes down or up |

Phones switch off WebGL canvases that have been off screen for a while. When such a demo comes back, `create` runs again, so keep anything worth remembering in `state`.

To see how a finished one is put together, read [`demos/sunflower.js`](demos/sunflower.js) for 2D or [`demos/julia.js`](demos/julia.js) for WebGL.

### 5. Check it and send it

```sh
node test.mjs
```

Look at it once in a window as narrow as a phone, too. Then send a pull request with a picture or a short screen recording, and say where the math comes from. One demo per pull request, please.

## What makes a good demo

- **It stops people scrolling.** It looks good and moves on its own before anyone touches it.
- **You can play with it.** Drag, tap or move a slider, and something visibly changes.
- **The math is right.** If a number can prove it, export a list of `facts` from your file, as [`demos/slide.js`](demos/slide.js) does. `node test.mjs` checks every one of them.
- **It is computed live, in one file.** No video and no packages. Only helpers that several demos share go in `lib/`.
- **It stays smooth.** All the demos share one page. Use a 2D canvas unless every pixel needs its own calculation, and write `heavy: true` next to `defaults` if it works the graphics card hard.
- **A curious twelve-year-old can follow the words.** If you only write one of the two languages, put the same text in both and say so in the pull request. We will translate it.

## Merging a demo

For maintainers: write its texts in [`seo/topics.mjs`](seo/topics.mjs), pick a `size` that fills the wall, then run

```sh
node seo/generate.mjs
node --test seo/pages.test.mjs
node media/record.mjs lissajous   # its moving picture for the README. Needs ffmpeg
```

Run the first two after changing `index.html` as well, because the other pages are built from it. After changing something in `lib/`, or one of the animations the skill carries, run `node skills/sync.mjs`.

## License

Whatever you send is published under the project’s [MIT license](LICENSE).
