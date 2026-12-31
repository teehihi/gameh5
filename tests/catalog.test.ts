import { expect, it } from 'vitest'
import { choose } from '../src/engine/ai'
import {
  cards,
  cardSchema,
  decks,
  factions,
  starters,
  validateCatalog,
  validateDeck,
} from '../src/engine/catalog'
import { newMatch, play } from '../src/engine/match'
import { effectText, condition } from '../src/engine/text'
import { filled } from '../src/engine/model'
import { legal } from '../src/engine/rules'
import { duel } from './fixtures'

it('checks card fields, uniqueness, deck references and text', () => {
  expect(cards).toHaveLength(44)
  validateCatalog(cards, decks)
  for (const c of cards) {
    expect(cardSchema.safeParse({ ...c, unknown: true }).success).toBe(false)
    expect(effectText(c)).not.toMatch(/undefined|NaN/)
    if (c.kind === 'unit') {
      expect(condition(c)).toBeTruthy()
      expect(cardSchema.safeParse({ ...c, atk: -1 }).success).toBe(false)
    }
  }
  expect(() => validateCatalog([...cards, cards[0]], decks)).toThrow()
  expect(() => validateCatalog(cards, decks.slice(1))).toThrow()
  expect(() =>
    validateCatalog(
      cards,
      decks.map((d) => ({ ...d, combo: ['ghost-unit'] })),
    ),
  ).toThrow()
})
it.each(factions)('validates deck edits to %s', (f) => {
  const d = starters(f)
  expect(validateDeck(d, f)).toBeNull()
  expect(validateDeck(d.slice(1), f)).toBeTruthy()
  expect(validateDeck([...d.slice(1), 'missing-id'], f)).toBeTruthy()
  expect(validateDeck(Array(24).fill(d[0]), f)).toBeTruthy()
  expect(validateDeck(d, f === factions[0] ? 'gear' : 'moon')).toBeTruthy()
  expect(() =>
    newMatch({ seats: [{ faction: f, list: [] }, { faction: 'gear' }], seed: 1, now: 0 }),
  ).toThrow()
})
it('makes the same choice for different hidden cards on an otherwise identical board', () => {
  const s = duel(null)
  s.players[1].back[0] = { id: 'moon-thuc', placed: 1, uid: 101 }
  const t = structuredClone(s)
  t.players[1].back[0]!.id = 'gear-xich'
  t.players[1].hand.reverse()
  t.players[1].deck.reverse()
  expect(choose(s)).toEqual(choose(t))
})
it('preserves every unique card and finishes every automated matchup', () => {
  for (const a of factions)
    for (const b of factions)
      for (const seed of [1, 7, 88, 450]) {
        let match = newMatch({
          seats: [{ faction: a }, { faction: b }],
          seed,
          now: 0,
          first: seed % 2 === 0 ? 0 : 1,
        })
        const identifiers = () =>
          match.players
            .flatMap((p) => [...p.hand, ...p.deck, ...p.grave, ...filled(p.field), ...filled(p.back)])
            .map((c) => c.id + '-' + c.uid)
            .sort()
            .join(';')
        const original = identifiers()
        while (!match.result) {
          const action = choose(match)
          expect(match.turn).toBeLessThanOrEqual(40)
          expect(match.revision).toBeLessThan(750)
          expect(legal(match)).toContainEqual(action)
          match = play(match, action)
          expect(identifiers()).toBe(original)
        }
        expect(match.turn).toBeGreaterThan(1)
        expect(['lp', 'deck']).toContain(match.result.reason)
      }
}, 20000)
