// Shared by the static HTML generator and the existing in-page language switch.
export const homes = {
  en: {
    path: '',
    card: 'social.jpg',
    heading: ['One sentence,', 'and AI', 'makes this.'],
    lang: 'en',
    hreflang: 'en',
    locale: 'en_US',
    title: 'Moving Math – Ask AI for an Interactive Math Animation',
    description: 'Say one sentence, and AI turns a math idea into an animation you can play with. Play with live examples: the birthday paradox, PageRank, rainbows, Fourier circles.',
  },
  zh: {
    path: 'zh/',
    card: 'social-zh.jpg',
    heading: ['说一句话，', 'AI 就能做出', '这样的动画'],
    lang: 'zh-CN',
    hreflang: 'zh-Hans',
    locale: 'zh_CN',
    title: '会动的数学｜说一句话，AI 做出能玩的数学动画 · Moving Math',
    description: '说一句话，AI 就把数学概念做成能上手玩的动画。先玩玩现成的：生日悖论、网页排名、彩虹、质数、傅里叶级数，每一帧都在浏览器里实时计算。',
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
