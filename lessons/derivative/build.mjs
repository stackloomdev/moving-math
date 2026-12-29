// node build.mjs  bundles src/ into dist/, which index.html (English) and zh.html (Chinese) both load
import { readFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import esbuild from 'esbuild'

const root = dirname(fileURLToPath(import.meta.url))

// KaTeX ships its fonts in three formats; current browsers only need woff2
const woff2Only = {
  name: 'woff2-only',
  setup(build) {
    build.onLoad({ filter: /katex\.min\.css$/ }, async ({ path }) => ({
      contents: (await readFile(path, 'utf8')).replace(/,url\([^)]+\.(woff|ttf)\) format\("[^"]+"\)/g, ''),
      loader: 'css',
    }))
  },
}

await rm(`${root}/dist`, { recursive: true, force: true })
const { metafile } = await esbuild.build({
  absWorkingDir: root,
  entryPoints: { app: 'src/main.tsx' },
  outdir: 'dist',
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome111', 'safari16.4', 'firefox121'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'file' },
  assetNames: 'fonts/[name]',
  plugins: [woff2Only],
  metafile: true,
})
for (const [file, { bytes }] of Object.entries(metafile.outputs)) {
  if (!file.includes('fonts/')) console.log(file, `${Math.round(bytes / 1024)} KB`)
}
