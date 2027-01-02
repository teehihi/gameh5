// Offline art step only. Keeps the original paintings out of the app bundle.
// Usage: npx tsx scripts/pack-art.ts [art directory] [output directory]
// Requires ImageMagick 7 with WebP. No external assets or downloads.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cards, factions, type Card } from '../src/engine/catalog'

const source = resolve(process.argv[2] ?? 'assets/card-art-source/art')
const manifest: {
  artworks: Array<{ id: string; sha256: string; bounds_at_alpha_16: number[] }>
} = JSON.parse(readFileSync(resolve(source, '../manifest.json'), 'utf8'))
const entries = new Map(manifest.artworks.map((entry) => [entry.id, entry]))
if (entries.size !== cards.length) throw new Error('Sai số lượng lá trong bộ tranh')
const destination = resolve(process.argv[3] ?? 'public/art')
const cell = { captains: 512, companions: 448, allies: 448, rites: 416 }
const names = Object.keys(cell) as Card['art']['sheet'][]
const input = (c: Card) => resolve(source, c.id + '.png')

for (const c of cards) {
  if (!existsSync(input(c))) throw new Error('Thiếu ' + input(c))
  const digest = createHash('sha256')
    .update(readFileSync(input(c)))
    .digest('hex')
  if (entries.get(c.id)?.sha256 !== digest) throw new Error('Sai bản gốc ' + c.id)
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
      // Fit the entire subject into the window. A small transparent bleed
      // keeps neighbouring cells safe at fractional device-pixel ratios.
      const [x, y, right, bottom] = entries.get(c.id)!.bounds_at_alpha_16
      const fit = Math.round(side * 0.926)
      args.push(
        '(',
        input(c),
        // Reset gravity for every cell, including the second cell in a row.
        '-gravity',
        'NorthWest',
        '-crop',
        right - x + 'x' + (bottom - y) + '+' + x + '+' + y,
        '+repage',
        '-colorspace',
        'sRGB',
        '-alpha',
        'on',
        '-filter',
        'Lanczos',
        '-resize',
        fit + 'x' + fit,
        '-background',
        'none',
        '-gravity',
        'center',
        '-extent',
        side + 'x' + side,
        ')',
      )
    }
    args.push('+append', ')')
  }
  const file = join(destination, name + '.webp')
  execFileSync('magick', [
    '-respect-parentheses',
    ...args,
    '-append',
    '-strip',
    '-quality',
    '86',
    '-define',
    'webp:method=6',
    file,
  ])
  // Re-read every alpha footprint. A valid unique WebP can still be missing
  // a paw, wing, or ribbon if crop coordinates inherited the previous gravity.
  const alpha = execFileSync('magick', [file, '-alpha', 'extract', '-depth', '8', 'gray:-'], {
    maxBuffer: 16 * 1024 * 1024,
  })
  const stride = side * factions.length
  for (const c of sheet) {
    const [x, y, r, b] = entries.get(c.id)!.bounds_at_alpha_16
    const scale = Math.round(side * 0.926) / Math.max(r - x, b - y)
    let minX = side,
      maxX = 0,
      minY = side,
      maxY = 0
    const start = c.art.row * side * stride + c.art.column * side
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        if (alpha[start + j * stride + i] < 16) continue
        minX = Math.min(i, minX)
        maxX = Math.max(i + 1, maxX)
        minY = Math.min(j, minY)
        maxY = Math.max(j + 1, maxY)
      }
    }
    if (
      Math.max(
        Math.abs(maxX - minX - (r - x) * scale),
        Math.abs(maxY - minY - (b - y) * scale),
        Math.abs(minX + maxX - side),
        Math.abs(minY + maxY - side),
      ) > 4
    ) {
      throw new Error('Incorrect alpha bounds ' + c.id + ' ' + [minX, minY, maxX, maxY])
    }
  }
  console.log(name, side * factions.length + ' × ' + side * rows, statSync(file).size, 'bytes')
}
