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
