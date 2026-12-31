import { existsSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import { cards, cardSchema, decks, deckSchema, starters, validateDeck } from '../src/engine/catalog'

for (const [key, schema] of [
  ['cards', cardSchema],
  ['decks', deckSchema],
] as const) {
  if (process.argv.includes('--export')) {
    writeFileSync(
      'docs/' + key + '.schema.json',
      JSON.stringify(z.toJSONSchema(z.array(schema)), null, 2) + '\n',
    )
  }
}
for (const card of cards) {
  if (!existsSync('public/art/' + card.art.sheet + '.webp')) throw new Error('Thiếu ảnh ' + card.id)
}
for (const deck of decks) {
  const list = starters(deck.faction)
  const error = validateDeck(list, deck.faction)
  if (error) throw new Error(error)
  console.log(deck.name, list.length + ' lá • ' + Object.keys(deck.cards).length + ' mẫu')
}
console.log(cards.length + ' mẫu đã qua kiểm tra dữ liệu và tài nguyên.')
