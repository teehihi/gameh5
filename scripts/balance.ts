import { writeFileSync } from 'node:fs'
import { choose } from '../src/engine/ai'
import { catalog, factions, schools, starters, type Faction } from '../src/engine/catalog'
import { newMatch, play } from '../src/engine/match'
import { OPENING, LANES, SLOTS, type Match } from '../src/engine/model'

const n = Number(process.argv[2] ?? 250)
if (!Number.isInteger(n) || n < 1) throw new Error('Số hạt xáo bài phải là số nguyên dương.')
const matrix = () =>
  Object.fromEntries(factions.map((f) => [f, { moon: 0, wild: 0, sun: 0, gear: 0 }])) as Record<
    Faction,
    Record<Faction, number>
  >
const wins = matrix(),
  games = matrix()
const byOrder = new Map(factions.map((f) => [f, { first: 0, second: 0, deckLoss: 0 }]))
const turns: number[] = []
let starterWins = 0,
  empty = 0,
  early = 0,
  attacks = 0,
  special = 0,
  traps = 0,
  deadHand = 0,
  shortGames = 0
function run(a: Faction, b: Faction, i: number, first: 0 | 1) {
  let s: Match = newMatch({
    seats: [{ faction: a }, { faction: b }],
    seed: Math.imul(0x9e3779b1, i + 1),
    first,
    now: 0,
  })
  for (const p of s.players) {
    if (
      !p.hand.some((x) => {
        const c = catalog[x.id]
        return c.kind === 'unit' && c.summon.normal
      })
    )
      deadHand++
  }
  while (!s.result) {
    if (s.revision >= 750 || s.turn > 40) throw new Error('Trận không tiến triển ' + [a, b, i, first])
    const move = choose(s)
    if (move.type === 'summon' && move.mode === 'special') special++
    if (move.type === 'attack') attacks++
    s = play(s, move)
  }
  const winner = s.result.winner
  if (a !== b) {
    const w = byOrder.get(winner === 0 ? a : b)!
    if (winner === first) w.first++
    else w.second++
    if (s.result.reason === 'deck') byOrder.get(winner === 0 ? b : a)!.deckLoss++
  }
  if (winner === first) starterWins++
  if (s.result.reason === 'deck') empty++
  if (s.turn <= 2) early++
  traps += s.log.filter((e) => e.type === 'trap').length
  if (s.turn === 1) throw new Error('Thắng trong lượt một')
  wins[winner === 0 ? a : b][winner === 0 ? b : a]++
  games[a][b]++
  games[b][a]++
  turns.push(s.turn)
  if (s.turn <= 4) shortGames++
}
for (const [x, a] of factions.entries())
  for (const b of factions.slice(x))
    for (let i = 0; i < n; i++) {
      run(a, b, i, 0)
      run(a, b, i, 1)
    }
turns.sort((a, b) => a - b)
const total = turns.length
const sum = (row: Record<Faction, number>) => Object.values(row).reduce((a, b) => a + b, 0)
const pct = (a: number, b = total) => ((100 * a) / b).toFixed(1) + '%'
const average = (a: number) => (a / total).toFixed(2)
// Inclusion-exclusion for drawing at least one copy from each named group.
// The groups must be disjoint. Copies are sampled without replacement.
function allPresent(size: number, groups: number[]) {
  function missing(excluded: number) {
    let p = 1
    for (let i = 0; i < OPENING; i++) p *= Math.max(0, size - excluded - i) / (size - i)
    return p
  }
  function step(i: number, excluded: number): number {
    if (i === groups.length) return missing(excluded)
    return step(i + 1, excluded) - step(i + 1, excluded + groups[i])
  }
  return step(0, 0)
}
const output = [
  '# Kết quả mô phỏng',
  '',
  'Bàn thử này có ' + LANES + ' ô quái + ' + SLOTS + ' ô phép/bẫy mỗi bên. Các trị số lá và bộ 24 lá giữ nguyên.',
  '',
  'Chạy `npm run balance -- ' +
    n +
    ' --save` để tái tạo tệp này. Mỗi cặp dùng ' +
    n +
    ' hạt xáo bài, mỗi hạt đánh hai ván đổi bên đi trước với hai tay mở đầu giữ nguyên. Có cả bốn cặp cùng phe. Máy hai bên dùng cùng chính sách trong [ai.ts](../src/engine/ai.ts), đi ngay và không xem bài úp hay tay đối phương.',
  '',
  '## Tỉ lệ thắng theo hàng',
  '',
  '| Phe | ' + factions.map((f) => schools[f].name).join(' | ') + ' | Khác phe |',
  '|:--|--:|--:|--:|--:|--:|',
  ...factions.map(
    (a) =>
      '| ' +
      schools[a].name +
      ' | ' +
      factions.map((b) => pct(wins[a][b], games[a][b])).join(' | ') +
      ' | **' +
      pct(sum(wins[a]) - wins[a][a], sum(games[a]) - games[a][a]) +
      '** |',
  ),
  '',
  'Đường chéo tính cả hai ghế nên luôn bằng 50%. Mỗi ô khác phe có ' +
    n * 2 +
    ' ván. Cột cuối gộp ba đối thủ khác nhau, mỗi đối thủ có cùng trọng số.',
  '',
  '## Ảnh hưởng của thứ tự đi',
  '',
  'Chỉ tính đấu khác phe. Mỗi phe có ' +
    n * (factions.length - 1) +
    ' ván cho mỗi thứ tự đi. Cột cuối tính số ván phe đó thua do rút hụt chia cho tổng số ván của phe đó.',
  '',
  '| Phe | Thắng khi đi trước | Thắng khi đi sau | Thua do hết bài |',
  '|:--|--:|--:|--:|',
  ...factions.map((f) => {
    const { first, second, deckLoss } = byOrder.get(f)!
    const attempts = n * (factions.length - 1)
    return (
      '| ' +
      [schools[f].name, pct(first, attempts), pct(second, attempts), pct(deckLoss, attempts * 2)].join(
        ' | ',
      ) +
      ' |'
    )
  }),
  '',
  '## Nhịp trận',
  '',
  '- ' + total + ' trận. Bên đi trước thắng ' + pct(starterWins) + '. Hết bài chiếm ' + pct(empty) + '.',
  '- ' +
    average(turns.reduce((a, b) => a + b, 0)) +
    ' lượt đơn mỗi trận. P10 / P50 / P90 lần lượt là ' +
    [0.1, 0.5, 0.9].map((p) => turns[Math.floor(total * p)]).join(' / ') +
    '. Khoảng quan sát ' +
    turns[0] +
    '–' +
    turns.at(-1) +
    ' lượt.',
  '- ' +
    early +
    ' ván kết thúc trước lượt 3. ' +
    pct(shortGames) +
    ' kết thúc trong bốn lượt đầu. ' +
    pct(deadHand, 2 * total) +
    ' tay mở đầu không có quái gọi thường.',
  '- Trung bình mỗi trận có ' +
    average(attacks) +
    ' đòn, ' +
    average(special) +
    ' lượt triệu hồi đặc biệt và ' +
    average(traps) +
    ' lần lật bẫy.',
  '',
  '## Cơ cấu bộ khởi đầu',
  '',
  '| Phe | Quái | Phép | Bẫy | Gọi thường được | Thiếu quái thường | Có bẫy | Có chủ lực | Đủ bộ ba |',
  '|:--|--:|--:|--:|--:|--:|--:|--:|--:|',
  ...factions.map((f) => {
    const cards = starters(f).map((id) => catalog[id])
    const normal = cards.filter((c) => c.kind === 'unit' && c.summon.normal).length
    const miss = 1 - allPresent(cards.length, [normal])
    const odds = [
      miss,
      allPresent(cards.length, [cards.filter((c) => c.kind === 'trap').length]),
      allPresent(cards.length, [cards.filter((c) => c.rarity === 'legend').length]),
      allPresent(
        cards.length,
        schools[f].combo.map((id) => schools[f].cards[id]),
      ),
    ]
    return (
      '| ' +
      schools[f].name +
      ' | ' +
      ['unit', 'spell', 'trap'].map((k) => cards.filter((c) => c.kind === k).length).join(' | ') +
      ' | ' +
      normal +
      ' | ' +
      odds.map((p) => pct(p, 1)).join(' | ') +
      ' |'
    )
  }),
  '',
  'Bốn cột cuối là xác suất lý thuyết trong năm lá đầu, trước mọi hiệu ứng. Tính bằng tích các lần rút không hoàn lại và nguyên lý bao hàm loại trừ. Đủ bộ ba nghĩa là có ít nhất một bản của từng lá trong phối hợp gợi ý, không tính các cách phối hợp tương đương.',
  '',
  'Mô phỏng đo hành vi của một máy theo luật cố định, không dự báo tỉ lệ thắng của người chơi. Các cặp dùng lại hạt nên không coi toàn bộ ván là phép thử độc lập. Không suy ra thời lượng thực từ tốc độ máy.',
  '',
].join('\n')
console.log(output)
if (process.argv.includes('--save')) writeFileSync('docs/simulation.md', output)
