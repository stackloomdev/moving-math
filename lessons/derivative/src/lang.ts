/** The page decides the language: index.html is English, zh.html is Chinese. Both load the same script. */
const chinese = document.documentElement.lang.startsWith('zh')

export const say = <T,>(en: T, zh: T): T => (chinese ? zh : en)
