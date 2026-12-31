import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import { cards, cardSchema, decks, deckSchema, starters, validateDeck } from '../src/engine/catalog'
import { cardType, condition, effectText, rarityText } from '../src/engine/text'

function snapshot(file: string, body: string) {
  if (process.argv.includes('--export')) writeFileSync(file, body)
  else if (!existsSync(file) || readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== body)
    throw new Error(file + ' cần cập nhật. Chạy npm run validate -- --export.')
}
for (const [key, schema] of [
  ['cards', cardSchema],
  ['decks', deckSchema],
] as const) {
  snapshot(
    'docs/' + key + '.schema.json',
    JSON.stringify(z.toJSONSchema(z.array(schema)), null, 2) + '\n',
  )
}
for (const card of cards) {
  if (!existsSync('public/art/' + card.art.sheet + '.webp')) throw new Error('Thiếu ảnh ' + card.id)
}
const table = [
  '# Danh mục thẻ và số bản trong bộ khởi đầu',
  '',
  'Tệp này dùng cùng dữ liệu và cách diễn đạt hiệu ứng với trò chơi. Chạy `npm run validate -- --export` để cập nhật. Xem [phân tích từng bộ](decks.md) và [luật kích hoạt](game-design.md).',
  '',
  'Chỉ số là giá trị gốc trước hiệu ứng sân. Mọi quái trừ chủ lực đều có thể gọi thường. Bẫy úp chờ ít nhất đến lượt kế tiếp. Phép duy trì chiếm một ô hàng sau.',
  '',
]
for (const deck of decks) {
  const list = starters(deck.faction)
  const error = validateDeck(list, deck.faction)
  if (error) throw new Error(error)
  console.log(deck.name, list.length + ' lá • ' + Object.keys(deck.cards).length + ' mẫu')
  table.push(
    '## ' + deck.name + ' · ' + list.length + ' lá',
    '',
    '| Lá và mã | Số bản | Loại | Độ hiếm | ATK / DEF | Triệu hồi và hiệu ứng |',
    '|:--|--:|:--|:--|--:|:--|',
  )
  for (const c of cards.filter((c) => c.faction === deck.faction)) {
    const wording = [condition(c), c.ability.when === 'none' ? '' : effectText(c)]
      .filter(Boolean)
      .join(' ')
    const row = [
      '**' + c.name + '**<br>`' + c.id + '`',
      deck.cards[c.id],
      cardType(c),
      rarityText[c.rarity],
      c.kind === 'unit' ? c.atk + ' / ' + c.def : '—',
      wording,
    ]
    table.push('| ' + row.map((cell) => String(cell).replaceAll('|', '\\|')).join(' | ') + ' |')
  }
  table.push('')
}
snapshot('docs/card-list.md', table.join('\n'))
console.log(cards.length + ' mẫu đã qua kiểm tra dữ liệu và tài nguyên.')
