---
name: moving-math
description: Turns an idea from math, physics, statistics, computer science or machine learning into a striking interactive animation that people can drag and play with, delivered as one HTML file that opens with a double click. Use it whenever someone wants to see, understand, teach or show a concept as something that moves, for example "show me why…", "visualize the birthday paradox", "make an interactive demo of eigenvectors", "用动画讲讲生日悖论", "做个能玩的数学动画", even if they never say the word animation. Also use it to put one of the ready-made Moving Math animations (Fourier circles, Hopf fibration, Julia sets, double pendulums, sunflower and others) on a web page, or to contribute a new one to the Moving Math gallery. Not for charts of someone's own data, for videos or for slide decks.
license: MIT
compatibility: Needs Node 22 or newer. Checking the result needs Chrome, Chromium or Edge. Tested with Claude only so far; Codex and Gemini models have not been tested yet.
---

# Moving Math

You are about to make something people stop for before they notice it is math. One picture fills the stage. It moves on its own, it answers the hand, and every frame is computed from the idea itself.

Which of these is it?

- **Make** a new animation: carry on below.
- **Use** a ready-made one on someone's page: read `references/use.md`.
- **Contribute** one to the gallery: read `references/contribute.md`.

`SKILL` below stands for the folder this file is in.

## 1. Get the facts straight

Write down in one sentence what is surprising here, and the two or three numbers that prove it. Work the numbers out in a few lines of code instead of recalling them. They go into the file as `facts`, and the checker runs them. An animation that is beautiful and wrong does harm, because people believe what they have seen.

## 2. Find the picture

This step decides everything. No polish rescues a dull picture, so spend your thinking here and not on code.

Come up with at least three pictures that differ in kind, not in color. Then judge them:

- Would someone who dislikes math stop scrolling for it?
- Can you see the idea without reading a word?
- **Where does it break?** Good ideas have a cliff: one setting where things snap, flip or fall apart. 137.5° makes a sunflower, 138° makes spokes. Build the whole piece around that cliff.
- What does the hand do? It should grab the thing itself. Sliders are for what cannot be grabbed.

The trap is the textbook figure: axes, a labelled curve, a formula lighting up term by term. It only explains to people who already understand. Start from the phenomenon, not from its diagram.

| The idea is about… | A picture that works | Example |
| --- | --- | --- |
| One rule, repeated | Grow a thousand of them, and let people turn the rule's one number | `sunflower` |
| Tiny differences that grow | Lay thousands of nearly equal runs on top of each other and let them come apart | `pendulum` |
| A value at every point | Every pixel computes its own, then stir what it depends on | `complex` |
| Something nobody can see: four dimensions, curved space | Make it solid and keep turning it in the missing direction | `hopf` |
| Chance | Run a thousand worlds at once, and let color show how each one ended | |
| The best, the shortest, the fastest | A race between rivals, one of them drawn by the visitor | |
| What a transformation does | Take a whole crowd along, not one arrow | |
| Order from simple local rules | Start from noise, let it settle, let people disturb it | |
| A network, or how something flows | Send a crowd through it and watch where it piles up | |

Tell the person in a sentence which picture you chose and why, then carry on. They can still redirect you.

## 3. Write the scene

Everything goes into one file, for example `birthday.js`. Before you write it, read

- `references/player.md`: what a scene file looks like, the drawing helpers, and the mistakes that cost the most time
- `references/look.md`: what makes these pieces look the way they do
- the example in `demos/` closest to your picture. They are 60 to 160 lines each, and they are the standard to meet:
  - `sunflower.js` 2D canvas, thousands of shaded pieces, a slider that follows the autopilot
  - `complex.js` a shader that computes every pixel, with things to drag
  - `hopf.js` a solid 3D shape with light, a camera to turn, many copies of one mesh
  - `pendulum.js` a simulation of thousands, with colors that multiply on white

Use a 2D canvas unless every pixel needs its own calculation or you need more than a few thousand pieces.

## 4. Look at it, honestly

```sh
node SKILL/scripts/check.mjs birthday.js
```

This packs `birthday.html`, visits it in a hidden browser, prints what is wrong and saves `birthday.check.png`: the page at four moments, while and after dragging, with every control moved, and on a phone. Fix what it reports. Then open the picture and judge it as a stranger would, because a report full of "ok" says nothing about whether it is any good:

- Look at the smallest version, bottom right. Would you stop for that?
- Cover the words. Is the idea still there?
- Is it a thing, or a diagram of a thing?
- Do the first eight seconds reach the cliff?
- Does it look like every other generated page: thin glowing lines on black, a small shape in the middle of nothing?

The moment that matters is often in between: the winner arriving, the shape about to snap. Ask for exactly that. Every quoted text is one picture from a fresh start, saved together as `birthday.show.png`:

```sh
node SKILL/scripts/check.mjs birthday.js "wait 2.4" "set people=70, wait 2" "hover .3 .4" "drag .3 .4 .7 .6, let go, wait 1" "click New guests, wait 1, phone"
```

`x` and `y` run from 0 to 1 across the stage. Ask for one picture alone and you get it large, which is how small faults show.

`references/look.md` ends with a list of what usually goes wrong and what cures it. Change the picture, not just the parameters, when the answer is no. Expect three to five rounds. The first version is never the one to hand over.

If there is no browser to check with, say so when you hand it over: nobody has looked at it yet.

## 5. The words

Write them in the person's language. Add a second language only if they ask, as `{ en: '…', zh: '…' }`.

- **title**: a claim or a surprise in at most eight words, or twelve Chinese characters, not the name of the theorem. "Miss the angle and the flower falls apart", not "The Golden Angle". Chinese can break in the middle of a word, so put a `\n` where the line should end if it runs over seven characters.
- **line**: one sentence that makes people want to touch it. It is for link previews and the gallery, the page itself does not show it.
- **text**: 30 to 45 words, or 60 to 90 Chinese characters, that a curious twelve-year-old can follow. More does not fit on a phone next to a control and a hint. Say what they see, then why, and name the theorem last.
- **hint**: what the hand can do, as an instruction. "Drag the picture to move c."
- **tex**: the one formula behind it, if there is one and there is room.

## 6. Hand it over

Give them the path of the page, one sentence on what to try first, and what you checked. Keep the `.js` file next to it for later changes, and delete the `.check.png` and `.show.png`.

The page carries a small link to Moving Math in its corner. Mention it, and that `credit: false` in `page` removes it.
