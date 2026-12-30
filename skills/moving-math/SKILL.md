---
name: moving-math
description: Turns an idea from math, physics, statistics, computer science or machine learning into a striking interactive animation that people can drag and play with, delivered as one HTML file that opens with a double click. Use it whenever someone wants to see, understand, teach or show a concept as something that moves, for example "show me why…", "visualize the birthday paradox", "make an interactive demo of eigenvectors", "用动画讲讲生日悖论", "做个能玩的数学动画", even if they never say the word animation. Also use it to put one of the ready-made Moving Math animations (Fourier circles, Hopf fibration, Julia sets, double pendulums, sunflower and others) on a web page, or to contribute a new one to the Moving Math gallery. Not for charts of someone's own data, for videos or for slide decks.
license: MIT
compatibility: Needs Node 22 or newer. Checking the result needs Chrome, Chromium or Edge. Tested with Claude and with Codex (gpt-6.3-astra); Gemini models have not been tested yet.
---

# Moving Math

You are about to make something people stop for before they notice it is math. One picture fills the stage. It moves on its own, it answers the hand, and every frame is computed from the idea itself.

Which of these is it?

- **Make** a new animation: carry on below.
- **Use** a ready-made one on someone's page: read `references/use.md`.
- **Contribute** one to the gallery: read `references/contribute.md`.

`SKILL` below stands for the folder this file is in.

**Before anything else, look at two pictures** with whatever tool shows you image files: `references/gallery.jpg`, fifteen pieces that set the standard, and `references/not-like-this.jpg`, what comes out when nobody thinks about it. Words describe the difference badly, your eyes get it at once. If you have already told the person which picture you will make, that was a guess made before you knew this. Drop it.

## 1. Get the facts straight

Write down in one sentence what is surprising here, and the two or three numbers that prove it. Work the numbers out in a few lines of code instead of recalling them. They go into the file as `facts`, and the checker runs them. An animation that is beautiful and wrong does harm, because people believe what they have seen.

## 2. Find the picture

This step decides everything. No polish rescues a dull picture, so spend your thinking here and not on code.

Come up with at least three pictures that differ in kind, not in color. The first one that comes to mind is usually everybody's first one, and the figure from the textbook or the encyclopedia is never one of the three. If the idea is already in the gallery, yours has to be a different picture. Then judge them:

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

**Then sketch all three, and choose with your eyes and not in your head.** Rough is fine: one scene each of 30 to 80 lines, `sketch-1.js` to `sketch-3.js`, with only `bg` and `ink` in `page`. No controls, no facts, no polish. But at full size, in color, moving, and going over the cliff within eight seconds. `references/player.md` shows what a scene looks like, so read it now.

```sh
node SKILL/scripts/check.mjs sketch-1.js sketch-2.js sketch-3.js
```

`sketches.png` has each of them after 1, 4 and 8 seconds. Open it next to `references/gallery.jpg`. Take the one your eye keeps going back to, even if another is cleverer or easier to explain. If none of them could hang in that gallery, throw all three away and think again. Ten more minutes here are worth more than an hour of polish later. Delete the sketches once you have chosen.

Tell the person which three you tried and which one won, a line each. Then carry on. They can still redirect you.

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

**The page around the picture is finished.** It looks the same for every animation and works on phones, with a keyboard and for people who turned animations off. Do not restyle it and do not add to it: no header, legend, caption, statistics, timeline, play button or progress counter, and no HTML or CSS in the scene file. You have the canvas and the fields of `page`, nothing else. An idea for one more panel is a sign that the picture does not say it yet. The scene files in the gallery are 60 to 460 lines long, and all of it goes into the picture.

## 4. Look at it, honestly

```sh
node SKILL/scripts/check.mjs birthday.js
```

This packs `birthday.html`, visits it in a hidden browser, prints what is wrong and saves `birthday.check.png`: the page at four moments, while and after dragging, with every control moved, and on a phone. Fix every FIX, and for every LOOK change something or have a reason not to. Then open the picture and judge it as a stranger would, because a report full of "ok" says nothing about whether it is any good. Hold it next to `references/gallery.jpg`:

- Look at the smallest version, bottom right. Would you stop for that?
- Cover the words. Is the idea still there?
- Is it a thing, or a diagram of a thing?
- Do the first eight seconds reach the cliff, and does the whole picture answer when it comes? One number that changes is not a cliff.
- Is it big enough? A whole object with air on every side is a product photo.
- Does it look like every other generated page: thin glowing lines on black, a small shape in the middle of nothing?

The moment that matters is often in between: the winner arriving, the shape about to snap. Ask for exactly that. Every quoted text is one picture from a fresh start, saved together as `birthday.show.png`:

```sh
node SKILL/scripts/check.mjs birthday.js "wait 2.4" "set people=70, wait 2" "hover .3 .4" "drag .3 .4 .7 .6, let go, wait 1" "click New guests, wait 1, phone"
```

`x` and `y` run from 0 to 1 across the stage. Ask for one picture alone and you get it large, which is how small faults show.

`references/look.md` ends with a list of what usually goes wrong and what cures it. Change the picture, not just the parameters, when the answer is no.

### Push it

The first version that works is fine, and fine is not what this is for. People have to say "wait, what?" That takes leaps, not polish. Try every one of these, look at the result, and keep what makes you look twice. Save each try as a copy and compare the copies side by side with the command you used for the sketches:

- **Ten times as many.** 100 things become 1,000, and 1,000 become 10,000. `references/player.md` says how to draw that many.
- **Too big for the stage.** Go closer until the edges cut it, until it feels like standing in front of the thing itself.
- **Weight.** Things fall, bounce, stretch, pile up, overshoot and settle. Nothing just fades in or slides to its place.
- **Light.** Highlights, shadows on the ground, a bright rim, colors that glow because their neighbors are dark.
- **Everyone takes part.** When the cliff comes, every single thing on the stage answers: it bursts, flips, lets go or snaps into line. Half a second of stillness just before makes it twice as strong.
- **A hand with power.** One drag moves hundreds of things and not one handle.

Then check again, and write down the three weakest things that are left. Expect three to five rounds. If it is still only nice, the picture is the problem: go back to the sketches.

If the checker says that no browser would start, your commands probably run in a sandbox. Ask for permission to run it outside, it tells you the exact command. Only if that is refused, hand the page over and say that nobody has looked at it yet.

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
