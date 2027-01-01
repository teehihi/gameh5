import { expect, it } from 'vitest'
import { cards, catalog, factions } from '../src/engine/catalog'
import { cardOrigin, chronicles, realms } from '../src/engine/realms'

it('links every one of the 44 cards to exactly one chapter of its own deck story', () => {
  for (const faction of factions) {
    const ids = chronicles[faction].chapters.flatMap((chapter) => chapter.cards)
    expect(ids.length).toBe(11)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => catalog[id]?.faction === faction)).toBe(true)
    expect(ids.sort()).toEqual(
      cards
        .filter((card) => card.faction === faction)
        .map((card) => card.id)
        .sort(),
    )
    for (const card of cards.filter((card) => card.faction === faction)) {
      const lore = cardOrigin(card)
      expect(lore.name).toBe(realms[faction].name)
      expect(lore.location).not.toBe(realms[faction].name)
      expect(lore.lore.length).toBeGreaterThan(45)
      expect(lore.lore).not.toBe(card.flavor)
    }
  }
})
