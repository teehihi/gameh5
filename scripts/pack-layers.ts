// Offline derivatives only. Vite never imports the source PNGs.
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import finishes from '../assets/card-art-source/finishes.json' with { type: 'json' }
import tags from '../assets/card-art-source/tags/manifest.json' with { type: 'json' }
import { factions } from '../src/engine/catalog'

const source = resolve('assets/card-art-source')
const output = resolve('public/art/layers')
mkdirSync(output, { recursive: true })
function webp(name: string, src: string, size: string, crop?: string) {
  const target = resolve(output, name + '.webp')
  execFileSync('magick', [
    resolve(source, src),
    ...(crop ? ['-crop', crop, '+repage'] : []),
    '-colorspace',
    'sRGB',
    '-filter',
    'Lanczos',
    '-resize',
    size,
    '-strip',
    '-quality',
    '89',
    '-define',
    'webp:method=6',
    target,
  ])
  console.log(name, statSync(target).size)
}

for (const deck of factions) webp(deck, 'backgrounds/' + deck + '.png', '512x512')
// Crops follow the external bezel. The aperture remains transparent.
webp('unit', 'frames/ornate.png', '512x736!', '966x1390+47+33')
webp('spell', 'frames/spell.png', '512x736!', '974x1398+43+30')
webp('trap', 'frames/trap.png', '512x736!', '974x1398+43+30')

for (const tag of tags.styles)
  webp('tag-' + tag.text.toLowerCase(), 'tags/' + tag.file, '240x96!', tag.runtime_crop)

for (const layer of finishes.images)
  webp(layer.role, layer.source, layer.role === 'energy' ? '96x96!' : '512x736!', layer.crop)
