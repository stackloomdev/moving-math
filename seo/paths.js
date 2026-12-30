// Shared by the static HTML generator and the existing in-page language switch.
export const homes = {
  en: {
    path: '',
    card: 'social.jpg',
    heading: ['Math you can', 'play with.'],
    more: 'Want another? Say one sentence, and AI makes it.',
    lang: 'en',
    hreflang: 'en',
    locale: 'en_US',
    title: 'Moving Math – Interactive Math Animations You Can Play With',
    description: 'Smash a planet and watch it come back together, write your name with spinning circles, walk around a rainbow. Every frame is live. Want another? AI makes it.',
  },
  zh: {
    path: 'zh/',
    card: 'social-zh.jpg',
    heading: ['能上手玩的', '数学动画'],
    more: '想看别的？说一句话，AI 再给你做一个',
    lang: 'zh-CN',
    hreflang: 'zh-Hans',
    locale: 'zh_CN',
    title: '会动的数学｜能上手玩的数学动画 · Moving Math',
    description: '炸碎一颗行星，看它自己拼回来；用旋转的圆写出你的名字；绕到彩虹侧面看一眼。每一帧都在浏览器里实时计算，中英双语。想看别的，说一句话让 AI 再做一个。',
  },
}

export const pathFor = (demo, lang) => demo.page
  ? demo.page[lang].replace(/index\.html$/, '')
  : homes[lang].path + demo.id + '/'

/** What the first screen shows, one after the other. Neighbors differ in color */
export const opening = ['planets', 'birthday', 'sky', 'pagerank', 'doors', 'rainbow', 'slide', 'primes', 'honeycomb', 'eigenvectors']

/** What an AI was told to make this: all of it, or without the end of the long ones */
export const asked = ({ ask }, lang, full) => ask[lang] + (ask.more ? (full ? ask.more[lang] : ' …') : '')
/** A note for the reader: which AI made it, and whether it was told so in the other language */
export function credit({ ask }, lang) {
  const zh = lang === 'zh'
  const notes = [ask.by && (zh ? `${ask.by} 做的` : `made by ${ask.by}`), ask.from !== lang && (zh ? '原话是英文' : 'asked in Chinese')].filter(Boolean)
  return notes.length ? (zh ? `（${notes.join('，')}）` : `(${notes.join(', ')})`) : ''
}
