// Shared by the static HTML generator and the existing in-page language switch.
export const homes = {
  en: {
    path: '',
    heading: ['Moving', 'Math'],
    lang: 'en',
    hreflang: 'en',
    locale: 'en_US',
    title: 'Moving Math – 10 Interactive Math Animations',
    description: 'Draw your name with Fourier circles, try a double pendulum and learn derivatives on a snowboard. Explore 10 interactive math demos in English or Chinese.',
  },
  zh: {
    path: 'zh/',
    heading: ['会动的', '数学'],
    lang: 'zh-CN',
    hreflang: 'zh-Hans',
    locale: 'zh_CN',
    title: '会动的数学｜10 个互动数学实验 · Moving Math',
    description: '用傅里叶级数画名字，观察双摆的混沌运动，踩上滑雪板学导数。10 个中英文互动数学实验，每一帧都在浏览器中实时计算。',
  },
}

export const pathFor = (demo, lang) => demo.page
  ? demo.page[lang].replace(/index\.html$/, '')
  : homes[lang].path + demo.id + '/'
