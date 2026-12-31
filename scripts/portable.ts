import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve, sep } from 'node:path'

// Produce a single downloadable file from the same JS and CSS as the PWA.
// Fail closed if the build ever gains lazy chunks or a new asset type.
const root = resolve('dist')
const read = (name: string) => readFileSync(join(root, name), 'utf8')
const kinds: Record<string, string> = {
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const html = read('index.html')
const scripts = Array.from(html.matchAll(/<script [^>]*src="([^"]+)"[^>]*><\/script>/g))
const styles = Array.from(html.matchAll(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/g))
if (scripts.length !== 1 || styles.length !== 1 || html.includes('rel="modulepreload"'))
  throw new Error('Bản HTML độc lập cần một tệp JS và một tệp CSS.')
const js = read(scripts[0][1]).replace(/<\/script/gi, '<\\/script')
const cssPath = styles[0][1]
const css = read(cssPath).replace(/url\(["']?([^"')]+)["']?\)/g, (url, name: string) => {
  if (name.startsWith('data:')) return url
  const path = resolve(root, dirname(cssPath), name)
  const mime = kinds[extname(path)]
  if (!path.startsWith(root + sep) || !mime) throw new Error('Không nhúng được ' + name)
  return 'url(data:' + mime + ';base64,' + readFileSync(path).toString('base64') + ')'
})
const marks = read('ui/marks.svg').replace(
  '<svg ',
  '<svg aria-hidden="true" style="position:absolute;width:0;height:0" ',
)
const notices = read('third-party-licenses.txt').replace(/<\/script/gi, '<\\/script')
const output = html
  .replace('<html ', '<html data-portable ')
  .replace(scripts[0][0], '')
  .replace(/<link [^>]*>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '</body>',
    () =>
      marks +
      '<script type="text/plain" id="licenses">' +
      notices +
      '</script>' +
      '<script type="module">' +
      js +
      '</script></body>',
  )
writeFileSync(join(root, 'gameh5-offline.html'), output)
console.log('dist/gameh5-offline.html · ' + Buffer.byteLength(output) + ' byte')
