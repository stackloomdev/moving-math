# Contribute an animation to the gallery

The gallery at https://moving-math.pjstack.dev grows through pull requests to https://github.com/stackloomdev/moving-math. A pull request is public and carries the person's name, so do this only when they ask for it, and show them what you are about to send before you send it.

1. **See whether it is taken.** Look through the open issues. If someone has claimed the idea, tell the person. Otherwise suggest a short comment or issue, so nobody starts on the same one.
2. **Fork and clone** the repository. There is nothing to install.
3. **Move the scene** into `demos/<name>.js`. Rename `scene` to the demo's name (`export const birthday = {`), one that nothing else in the file uses. The import of `../lib/gl.js` already fits. Leave `page` out, and make sure nothing in the file still uses it. Keep `facts`: the site's tests run them, so write their names in English, like the comments.
4. **List it** at the end of `demos/index.js`: import it, then add `{ id, scene, bg, ink, ask, title, line, text, tex, hint, controls }` from your `page`, and `fade` if you used it.
   - The site is in English and Chinese, so every text becomes `{ en: '…', zh: '…' }`. If the person speaks only one of them, write the other yourself and say in the pull request that nobody has proofread it.
   - Words drawn on the stage need both as well: make them a setting, `defaults: { words: words.en }`, and list them under `options: both(words)`, as `demos/slide.js` does.
   - `ask` is what the person told you to make, word for word: `{ en: '…', zh: '…', from: 'en', by: 'Claude' }`, where `from` is the language they used and `by` is the AI that made it: Claude, Codex, or whatever you are. The site shows it in a speech bubble, so ask them first, and leave out anything private.
5. **Check it on the site.** `node serve.mjs`, then http://localhost:4180/#<name>. On the wall it is small and cannot be dragged (`pointer.hands` is false), so it has to look good there with nothing but hovering. Opened in full there is a round button in the top right corner: keep words and numbers 80 pixels away from that edge. Run `node test.mjs`. `seo/pages.test.mjs` will complain about a missing page. That is expected, the maintainers add it when they merge.
6. **Show the person** the files, the text of the pull request, and a picture or a short screen recording. Ask which name and email the commit should carry, because both become public. Open the pull request once they agree. Say where the math comes from, and that it was made with this skill.

`CONTRIBUTING.md` in the repository has the details. Leave the pages for search engines and the tile's `size` to the maintainers.
