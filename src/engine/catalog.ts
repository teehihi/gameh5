import { z } from 'zod'
import rawCards from '../data/cards.json' with { type: 'json' }
import rawDecks from '../data/decks.json' with { type: 'json' }

export const factions = ['moon', 'wild', 'sun', 'gear'] as const
export const DECK_SIZE = 24
export const MAX_COPIES = 3
const faction = z.enum(factions)
const id = z.string().regex(/^[a-z]+(?:-[a-z]+)+$/)
const value = z.int().min(0).max(3000)
const change = z.int().min(-1200).max(1200)
const art = z.strictObject({
  sheet: z.enum(['captains', 'companions', 'allies', 'rites']),
  column: z.int().min(0).max(3),
  row: z.int().min(0).max(3),
})
const card = z.strictObject({
  id,
  name: z.string().min(2),
  art,
  faction,
  rarity: z.enum(['common', 'rare', 'legend']),
  flavor: z.string().min(5),
})
const special = z.enum([
  'never',
  'spell',
  'company',
  'guard',
  'support',
  'outnumbered',
  'spent',
  'tide',
  'injured',
])
const stateChange = z.strictObject({
  op: z.literal('gain'),
  draw: z.int().min(0).max(2),
  heal: z.int().min(0).max(1000),
})
const aura = z.strictObject({
  op: z.literal('aura'),
  target: z.enum(['self', 'team', 'others']),
  scale: z.enum(['one', 'allies', 'guard', 'spell', 'supports', 'tide', 'alone', 'defending', 'spent']),
  atk: change,
  def: change,
})
const alter = z.strictObject({
  op: z.literal('alter'),
  atk: change,
  def: change,
  duration: z.enum(['turn', 'field']),
})
const rotate = z.strictObject({ op: z.literal('rotate') })
const unit = card.extend({
  kind: z.literal('unit'),
  atk: value,
  def: value,
  summon: z.strictObject({ normal: z.boolean(), special }),
  ability: z.discriminatedUnion('when', [
    z.strictObject({ when: z.literal('present'), effect: aura }),
    z.strictObject({ when: z.literal('summoned'), effect: stateChange }),
    z.strictObject({ when: z.literal('none') }),
  ]),
})
const spell = card.extend({
  kind: z.literal('spell'),
  ability: z.discriminatedUnion('when', [
    z.strictObject({ when: z.literal('present'), effect: aura.extend({ target: z.literal('team') }) }),
    z.strictObject({
      when: z.literal('played'),
      effect: z.discriminatedUnion('op', [
        stateChange,
        alter.extend({ target: z.enum(['ally', 'enemy', 'allies']) }),
        rotate.extend({ target: z.literal('enemy') }),
        z.strictObject({ op: z.literal('break'), target: z.literal('support') }),
      ]),
    }),
  ]),
})
const trap = card.extend({
  kind: z.literal('trap'),
  ability: z.discriminatedUnion('when', [
    z.strictObject({
      when: z.enum(['attack', 'direct']),
      effect: z.strictObject({ op: z.literal('cancel'), heal: value }),
    }),
    z.strictObject({
      when: z.literal('targeted'),
      effect: alter.extend({ target: z.enum(['attacker', 'defender']) }),
    }),
    z.strictObject({ when: z.literal('special'), effect: z.union([rotate, alter]) }),
  ]),
})
export const cardSchema = z.discriminatedUnion('kind', [unit, spell, trap])
export const deckSchema = z.strictObject({
  faction,
  name: z.string(),
  style: z.string(),
  identity: z.string(),
  story: z.string(),
  tactic: z.string(),
  weakness: z.string(),
  combo: z.array(id).min(2).max(3),
  cards: z.record(id, z.int().min(1).max(MAX_COPIES)),
})
export type Faction = z.infer<typeof faction>
export type Card = z.infer<typeof cardSchema>
export type Monster = z.infer<typeof unit>
export type Spell = z.infer<typeof spell>
export type Trap = z.infer<typeof trap>
export type Aura = z.infer<typeof aura>
export type Special = z.infer<typeof special>
export type Alter = z.infer<typeof alter>
export type Deck = z.infer<typeof deckSchema>

export const cards = z.array(cardSchema).parse(rawCards)
export const decks = z.array(deckSchema).parse(rawDecks)
export const catalog: Readonly<Record<string, Card>> = Object.fromEntries(cards.map((c) => [c.id, c]))
export const schools = Object.fromEntries(decks.map((d) => [d.faction, d])) as Record<Faction, Deck>
export const starters = (f: Faction): string[] =>
  Object.entries(schools[f].cards).flatMap(([key, n]) => Array<string>(n).fill(key))
export const copyLimit = (c: Card) => (c.rarity === 'legend' ? 2 : MAX_COPIES)
export function validateDeck(list: readonly string[], f: Faction) {
  if (list.length !== DECK_SIZE) return 'Bộ cần đúng ' + DECK_SIZE + ' lá.'
  const counts = new Map<string, number>()
  for (const key of list) {
    const c = catalog[key]
    if (!c || c.faction !== f) return 'Chỉ dùng lá cùng phe.'
    const count = (counts.get(key) ?? 0) + 1
    if (count > copyLimit(c)) return c.name + ' chỉ được có ' + copyLimit(c) + ' bản.'
    counts.set(key, count)
  }
  return null
}

export function validateCatalog(entries: Card[], kits: Deck[]) {
  const ids = new Set<string>()
  const artworks = new Set<string>()
  for (const c of entries) {
    const key = JSON.stringify(c.art)
    const rows = { captains: 1, companions: 3, allies: 3, rites: 4 }[c.art.sheet]
    if (ids.has(c.id) || artworks.has(key) || c.art.row >= rows || factions[c.art.column] !== c.faction)
      throw new Error('Trùng mã hoặc sai tọa độ tranh của ' + c.id)
    ids.add(c.id)
    artworks.add(key)
    if (c.kind === 'unit' && !c.summon.normal && c.summon.special === 'never')
      throw new Error('Không thể gọi ' + c.id)
    if (c.kind === 'unit' && c.rarity === 'legend' && c.art.sheet !== 'captains')
      throw new Error('Sai chủ lực ' + c.id)
  }
  if (kits.length !== factions.length || new Set(kits.map((d) => d.faction)).size !== kits.length)
    throw new Error('Mỗi phe cần một bộ khởi đầu.')
  for (const kit of kits) {
    const entriesInKit = entries.filter((c) => c.faction === kit.faction)
    const keys = Object.keys(kit.cards)
    if (
      keys.length !== entriesInKit.length ||
      !entriesInKit.every((c) => kit.cards[c.id] > 0 && kit.cards[c.id] <= copyLimit(c)) ||
      !kit.combo.every((k) => keys.includes(k)) ||
      Object.values(kit.cards).reduce((a, b) => a + b, 0) !== DECK_SIZE ||
      new Set(entriesInKit.map((c) => c.kind)).size !== 3 ||
      entriesInKit.filter((c) => c.rarity === 'legend').length !== 1
    )
      throw new Error('Bộ khởi đầu không hợp lệ ' + kit.name)
  }
}

validateCatalog(cards, decks)
