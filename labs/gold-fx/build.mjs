/* global process, console */
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = dirname(fileURLToPath(import.meta.url))
const out = process.argv[2] ?? resolve(dir, '../../dist/gold-fx-lab.html')
const result = await build({
  entryPoints: [resolve(dir, 'lab.js')],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: ['es2022'],
  loader: { '.glb': 'dataurl', '.webp': 'dataurl', '.wav': 'dataurl', '.ogg': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const script = result.outputFiles[0].text.replaceAll('</script', '<\\/script')
const source = await readFile(resolve(dir, 'template.html'), 'utf8')
const notice = await readFile(resolve(dir, '../../node_modules/three/LICENSE'), 'utf8')
await mkdir(dirname(out), { recursive: true })
await writeFile(
  out,
  source.replace(
    '<!-- SCRIPT -->',
    () =>
      '<!-- THREE.js License\n' +
      notice.replaceAll('--', '—') +
      '\n-->\n<script>' +
      script +
      '</script>',
  ),
)
console.log(out)
