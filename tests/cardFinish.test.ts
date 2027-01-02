import { expect, test } from 'vitest'
import { parseProof } from '../src/ui/cardFinish'
import { cards } from '../src/engine/catalog'

test('preview badges require an explicit proof link and never change catalog rarities', () => {
  expect(parseProof('')).toEqual({})
  expect(parseProof('?tag=SR')).toEqual({})
  expect(parseProof('?preview=card&tag=legend').tag).toBeUndefined()
  for (const tag of ['N', 'R', 'SR', 'SSR', 'UR']) {
    expect(parseProof('?preview=card&tag=' + tag).tag).toBe(tag)
  }
  expect(
    ['common', 'rare', 'legend'].map((rank) => cards.filter((card) => card.rarity === rank).length),
  ).toEqual([25, 15, 4])
})

test('the cosmetic rail is opt-in and independent of the frame and badge', () => {
  expect(parseProof('?tag=UR&frame=vip&energy=4')).toEqual({})
  expect(parseProof('?preview=card&tag=UR').energy).toBeUndefined()
  expect(parseProof('?preview=card&energy=4')).toEqual({ energy: 4 })
  expect(parseProof('?preview=card&frame=vip&tag=N')).toEqual({ frame: 'vip', tag: 'N' })
  for (const invalid of ['-1', '0', '1.5', 'NaN', 'Infinity', '1000000000']) {
    expect(parseProof('?preview=card&energy=' + invalid).energy).toBeUndefined()
  }
})
