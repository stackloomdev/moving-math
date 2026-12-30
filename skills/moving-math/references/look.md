# The look

These pieces are posters that move. A poster works from across the street: one color, one thing, nothing to figure out first. `gallery.jpg` in this folder shows fifteen of them.

**One loud, flat ground.** A single saturated color, edge to edge, shared by the picture and the words. The object sits right on it, without a frame, a card or a border. Take a different ground from piece to piece. Cream, beige, off-white and near-black with a tint are what every generated page uses.

If the ground itself has to change, say from noon to dusk, paint it over the whole stage yourself, and set `fade: true` so that it melts into the page color beside it.

**One thing, too big.** It fills the short side of the stage and may run off the edges. Cropping feels close, shrinking feels like an illustration in a manual. In most of the gallery, the picture is cut by an edge or fills the stage from side to side.

**Made of many.** 1,100 seeds, 3,000 pendulums, 200 rings, every single pixel. The richness comes from repeating the rule, never from decoration. If you are tempted to add sparkles, add more of the real thing instead. Fewer than a few hundred moving pieces is rarely enough.

**It is a thing, not a symbol.** Give it some light. In 3D: light from the upper left, a small highlight, a brighter rim, and distance that fades into the ground color. In 2D: a shaded stamp instead of a flat disc, translucent layers that build up, a darker lower edge. A flat vector circle says diagram, the same circle with a little light says marble.

**Color carries meaning.** Hue answers a question: which one, which direction, how fast, who won. Four to seven vivid stops through `ramp`. When color has nothing to say, use one color and its shades.

**Always moving, never nervous.** Slow tours that linger where it is interesting, everything eased. The one sudden moment is the cliff, and then everything on the stage takes part.

**Almost no words on the stage.** A number or two that change as people play, large and quiet in a corner, if watching them is part of the fun or people need them to follow along. Everything else belongs in the panel. No axes, no grid, no legend, no labels with arrows.

**Lines have weight.** At least 2 CSS pixels, with round ends.

## Grounds and gradients that work

| Ground | Text | Gradient |
| --- | --- | --- |
| `#e8301c` red | `#ffffff` | White drawing, nothing else |
| `#06303a` deep teal | `#fff1d8` | `#0b6b72 #8fd6c4 #fff3d9 #ffb35c #e8502e #7d1538` |
| `#14603a` green | `#ffe98a` | `#6b2f0a #c9620c #ffad14 #ffdc4a` |
| `#1b0d38` night violet | `#ffffff` | `#ff5a5f #ffb13d #fff08a #5fe3b0 #3fb7ff #8a6bff #ff6fc4`, looped |
| `#ffffff` white | `#17122b` | `#ff1f5a #ff6a00 #ffd400 #1fc46b #00a8ff #5b2bff #d61fd0`, multiplied so that overlaps go dark |
| `#ffc800` yellow | `#1d1208` | Glossy near-black |
| `#ffd9ec` pink | `#1c1147` | `#20267a #1b6fb3 #19b3a6 #8fdc7a #ffdf5a #ff9440 #f0503c` |
| `#1b2fff` cobalt | `#ffffff` | `#ffe45c #ffb08a #ff86cf` |

They are starting points. Pick the ground for its contrast with the object: a light thing on a deep ground, a dark thing on a bright one.

## When it does not work

| What you see | What cures it |
| --- | --- |
| It looks like a diagram | Remove every axis and label. Show a hundred times more of them. Add light |
| It looks empty or timid | Scale the object up until the edges cut it |
| It looks muddy | Fewer hues, a brighter ground, more contrast between object and ground |
| The eye does not know where to go | One thing gets full strength, everything else steps back by half |
| It is the same after ten seconds | Bring the cliff into the first eight, and let the tour travel further |
| It needs a legend, a counter or a caption | The picture does not say it yet. Put the information into color, size or number of the things themselves |
| The honest simulation does not look like the thing people know | Compute what decides the outcome, then choose freely how to show it: fewer rays, stronger colors, slower time. Say in `text` what is exaggerated |
| It is pretty, but shows nothing | The picture is not tied to the idea. Go back and choose another picture |
| It twitches | Ease the values, simulate in fixed steps |
| It could be any generated page | Usually a dark ground, thin glowing lines and small particles. Change the ground first, then the weight |
