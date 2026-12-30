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
    description: 'Write your name with spinning circles, walk around a rainbow, watch half the balloons burst at guest 23. Every frame is live. Want another? AI makes it.',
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
    description: '用旋转的圆写出你的名字，绕到彩虹侧面看一眼，数到第 23 个人气球爆掉一半。每一帧都在浏览器里实时计算，中英双语。想看别的，说一句话让 AI 再做一个。',
  },
}

export const pathFor = (demo, lang) => demo.page
  ? demo.page[lang].replace(/index\.html$/, '')
  : homes[lang].path + demo.id + '/'

/** What the first screen shows, one after the other. Neighbors differ in color */
export const opening = ['rainbow', 'birthday', 'slide', 'pagerank', 'eigenvectors', 'primes', 'honeycomb']

/** What an AI was told to make this: all of it, or without the end of the long ones */
export const asked = ({ ask }, lang, full) => ask[lang] + (ask.more ? (full ? ask.more[lang] : ' …') : '')
/** A note for the reader if that was said in the other language */
export const translated = ({ ask }, lang) => (ask.from === lang ? '' : { en: '(asked in Chinese)', zh: '（原话是英文）' }[lang])
