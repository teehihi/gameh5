// Offline art step only. Keeps the original paintings out of the app bundle.
// Usage: npx tsx scripts/pack-art.ts /path/to/square-pngs [output directory]
// Requires ImageMagick 7 with WebP. No external assets or downloads.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cards, factions, type Card } from '../src/engine/catalog'

const source = process.argv[2]
if (!source) throw new Error('Cần thư mục tranh gốc, mỗi ảnh vuông đặt tên theo mã lá <id>.png.')
const destination = resolve(process.argv[3] ?? 'public/art')
const cell = { captains: 512, companions: 448, allies: 448, rites: 416 }
const names = Object.keys(cell) as Card['art']['sheet'][]
const input = (c: Card) => resolve(source, c.id + '.png')

for (const c of cards) {
  if (!existsSync(input(c))) throw new Error('Thiếu ' + input(c))
}
const sizes = execFileSync('magick', ['identify', '-ping', '-format', '%w %h\n', ...cards.map(input)], {
  encoding: 'utf8',
})
  .trim()
  .split('\n')
cards.forEach((c, i) => {
  const [w, h] = sizes[i].split(' ').map(Number)
  if (w !== h || w < cell[c.art.sheet]) throw new Error('Kiểm tra kích thước ' + c.id)
})

mkdirSync(destination, { recursive: true })
for (const name of names) {
  const side = cell[name]
  const sheet = cards.filter((c) => c.art.sheet === name)
  const rows = sheet.length / factions.length
  const args: string[] = []
  for (let row = 0; row < rows; row++) {
    args.push('(')
    for (let column = 0; column < factions.length; column++) {
      const c = sheet.find((c) => c.art.column === column && c.art.row === row)
      if (!c) throw new Error('Ô trống ' + [name, row, column].join('/'))
      args.push(
        '(',
        input(c),
        '-colorspace',
        'sRGB',
        '-alpha',
        'off',
        '-filter',
        'Lanczos',
        '-resize',
        side + 'x' + side,
        ')',
      )
    }
    args.push('+append', ')')
  }
  const file = join(destination, name + '.webp')
  execFileSync('magick', [
    ...args,
    '-append',
    '-strip',
    '-quality',
    '80',
    '-define',
    'webp:method=6',
    file,
  ])
  console.log(name, side * factions.length + ' × ' + side * rows, statSync(file).size, 'bytes')
}
