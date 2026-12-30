# Put a ready-made animation on a page

See them all moving at https://moving-math.pjstack.dev. Pick with the person if they have not said which one, and match it to their page: its color, its mood, and whether text has to be readable on top.

| Demo | What it shows | Settings |
| --- | --- | --- |
| `fourier` | Spinning circles write any word | `words` (a list), `circles`, `font`, `paper`, `ink` |
| `pendulum` | Thousands of double pendulums coming apart, on white | `spread` (how different the starts are, 0.0005 to 0.15), `angle` |
| `hopf` | Linked rings folding through four dimensions | `open` (how much of it, 0.1 to 1), `speed`, `back` (its ground color) |
| `julia` | A fractal that keeps rearranging itself | drag |
| `descent` | Balls rolling down a colorful landscape | `kind` (`all`, `sgd`, `momentum`, `adam`), `sky` |
| `sunflower` | Seeds that pack or split into spokes | `angle`, `seeds`, `petals`, `label`, `ground` |
| `complex` | Rainbow colors swirling around dots | drag |
| `turing` | Glossy spots and mazes growing | `recipe` (`leopard`, `maze`, `coral`, `spots`, `holes`), `ground`, `ink` |
| `hyperbolic` | Tiles shrinking towards a rim nobody can reach | `tiling` (such as `'7,3'`), `colors` |
| `rainbow` | A rainbow of balls that turns into a cone when you walk around it | `high` (0 to 1) |
| `birthday` | A wall of balloons that burst when two guests share a birthday | `people` (1 to 80), `rule` (`any`, `me`), `words` |
| `planets` | A planet of marbles bursts, and every piece comes home after one year | `law` (how gravity fades, 1.8 to 2.2) |
| `sky` | The sun sinks into the sea, and the sky turns from blue to red | `air` (0 to 100), `position` (`auto`, `high`, `low`) |
| `doors` | Nine doors with goats and cars, three games at once | `first` (1, 2 or 3) |
| `pagerank` | Streams of marbles that pile up on the important web pages | `bored` (0 to 1) |
| `primes` | A spiral of numbers in which the primes line up | `turn` (6 to 60), `lit` (`primes`, `random`) |
| `eigenvectors` | A disk of beads pushed through a matrix | `m` (such as `[0, -1, 1, 0]`), `words` |
| `slide` | Marbles racing down 41 slides | `show` (`lots`, `two`), `words` |
| `honeycomb` | Round rooms squeezed into hexagons, and a bee | `shape` (`tri`, `square`, `bee`), `squeeze` (0 to 1), `words` |

`words` holds what is written on the picture. It is English unless you pass the Chinese set, which every one of these files exports: `import { slide, words } from …`, then `{ words: words.zh }`.

## The quickest way

```html
<div id="flower" style="height: 480px"></div>

<script type="module">
  import { play } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/lib/play.js'
  import { hopf } from 'https://cdn.jsdelivr.net/gh/stackloomdev/moving-math@main/demos/hopf.js'

  const demo = play(hopf, document.querySelector('#flower'), { speed: 2 })
  demo.set({ open: 0.5 }) // change anything while it runs
</script>
```

The element decides the size, so it needs a height.

For a site that goes live, keep a copy in the project instead. Then it cannot change or disappear underneath them. If the project has a build step, copy `lib/` and the demo file and import them. If it is a plain page, make one ordinary script, which also works when the page is opened with a double click:

```sh
node SKILL/scripts/embed.mjs hopf   # writes hopf.embed.js
```

```html
<script src="hopf.embed.js"></script>
<script>movingMath.play(movingMath.hopf, document.querySelector('#top'), { drag: false })</script>
```

`sunflower`, `pendulum`, `complex` and `hopf` are in this skill's `demos/` folder, the others are at https://github.com/stackloomdev/moving-math/tree/main/demos. The license note at the top of the file has to stay, a visible link is not needed.

## Behind other content

- Pass `drag: false`, so the page still scrolls and links on top still work.
- Put the element behind with `position: absolute; inset: 0; z-index: -1`, inside a parent with `position: relative; isolation: isolate`.
- Bring the ground color of the animation and the section around it together, and give the text the opposite: light on dark, dark on light.
- Lay a soft shade of the ground color between the picture and the words, such as `radial-gradient(closest-side, rgb(43 26 18 / .85), transparent)`. The animation keeps moving, so the text has to be readable at every moment and not only in the first frame.
- On a device without WebGL the player leaves a short note. Behind other content, hide it: `.broken { display: none }`.

Look at the result at several moments. The checker can photograph any page: `node SKILL/scripts/check.mjs index.html "wait 1" "wait 5" "wait 9" "wait 3, phone"`.

## In React and other frameworks

Start it when the component appears and stop it when it goes away:

```jsx
export function Demo({ scene, options, height = 480 }) {
  const box = useRef(null)
  useEffect(() => {
    const demo = play(scene, box.current, options)
    return () => demo.stop()
  }, [scene])
  return <div ref={box} style={{ height }} />
}
```

## Other colors

Where there is no setting for it, copy the demo file and change the list of colors in its `ramp` or `rampTexture` call. `references/look.md` has grounds and gradients that go together.

A page made with this skill can be used as well: put it in an `iframe` and add `#bare` to its address to show the picture without the words.
