import { catalog, type Card } from '../engine/catalog'
import { other, type HandMove, type Match, type Play, type Seat, type Stance } from '../engine/model'
import { canStrike, handMoves, mistBlocks, stats, unavailable } from '../engine/rules'

export type Selection =
  | { kind: 'hand'; uid: number; mode: 'normal' | 'special'; stance: Stance }
  | { kind: 'unit'; owner: Seat; lane: number }
  | { kind: 'support'; owner: Seat; slot: number }
export type Overlay =
  | { kind: 'pause' | 'tide' | 'help' | 'history' | 'surrender' | 'end' | 'hand' }
  | { kind: 'card'; id: string; field?: { seat: Seat; lane: number } }
  | { kind: 'grave'; seat: Seat }

export const selectHand = (moves: HandMove[], uid: number): Selection => ({
  kind: 'hand',
  uid,
  stance: 'attack',
  mode: moves.some((m) => m.type === 'summon' && m.mode === 'special') ? 'special' : 'normal',
})
export const unitZone = (owner: Seat, lane: number) => 'unit-' + owner + '-' + lane
export const supportZone = (owner: Seat, slot: number) => 'support-' + owner + '-' + slot
export const playerZone = (owner: Seat) => 'player-' + owner

export function selectedCard(s: Match, item: Selection | null): Card | undefined {
  if (!item) return
  if (item.kind === 'hand') {
    const hand = s.players[0].hand.find((c) => c.uid === item.uid)
    return hand && catalog[hand.id]
  }
  if (item.kind === 'unit') {
    const u = s.players[item.owner].field[item.lane]
    return u ? catalog[u.id] : undefined
  }
  const b = s.players[item.owner].back[item.slot]
  if (!b || (item.owner === 1 && catalog[b.id].kind === 'trap')) return
  return catalog[b.id]
}

// A single map drives both taps and drops. A zone can execute only a move from the engine.
export function destinations(s: Match, item: Selection | null, options: Play[]) {
  const zones = new Map<string, Play>()
  if (!item || s.active !== 0 || s.result) return zones
  if (item.kind === 'unit' && item.owner === 0) {
    for (const move of options)
      if (move.type === 'attack' && move.lane === item.lane) {
        zones.set(move.target === null ? playerZone(1) : unitZone(1, move.target), move)
      }
  }
  if (item.kind === 'hand') {
    const c = selectedCard(s, item)
    for (const m of options) {
      if (!('uid' in m) || m.uid !== item.uid) continue
      if (m.type === 'summon' && m.mode === item.mode && m.stance === item.stance)
        zones.set(unitZone(0, m.lane), m)
      if (m.type === 'place') zones.set(supportZone(0, m.slot), m)
      if (m.type === 'cast' && c?.kind === 'spell' && c.ability.when === 'played') {
        const e = c.ability.effect
        if (m.target === null) zones.set('instant', m)
        else if (e.op === 'break') zones.set(supportZone(1, m.target), m)
        else if ('target' in e) zones.set(unitZone(e.target === 'ally' ? 0 : 1, m.target), m)
      }
    }
  }
  return zones
}

export function hint(s: Match, item: Selection | null, options: Play[], card?: Card) {
  if (s.result) return 'Trận đấu đã kết thúc.'
  if (s.active === 1) return 'Đối thủ đang suy tính…'
  if (item?.kind === 'hand' && card) {
    if (!handMoves(s, item.uid).length) return unavailable(s, card)
    if (card.kind === 'unit') return 'Chọn một ô quái đang sáng.'
    if (card.kind === 'trap') return 'Chọn ô hàng sau để đặt bẫy úp.'
    if (card.ability.when === 'present') return 'Chọn ô hàng sau để duy trì phép.'
    const e = card.ability.effect
    if (e.op === 'break') return 'Chọn một ô phép hoặc bẫy đối thủ.'
    if ('target' in e && e.target === 'ally') return 'Chọn một quái của bạn.'
    if ('target' in e && e.target === 'enemy') return 'Chọn một quái đối thủ.'
    return 'Dùng ngay để kích hoạt phép.'
  }
  if (item?.kind === 'support') {
    if (!card) return 'Bẫy úp của đối thủ. Hiệu ứng còn ẩn.'
    if (item.owner === 1) return 'Phép duy trì của đối thủ.'
    return card.kind === 'trap' ? 'Tự lật khi đủ điều kiện từ lượt sau.' : 'Bỏ phép để giải phóng ô này.'
  }
  if (item?.kind === 'unit') {
    if (item.owner === 1) return 'Quái của đối thủ.'
    const u = s.players[0].field[item.lane]!
    if (u.attacked === s.turn) return 'Quái này đã tấn công trong lượt.'
    if (s.turn === 1) return 'Lượt 1 chưa được tấn công hoặc đổi thế.'
    if (u.stance === 'attack' && mistBlocks(s, item.lane))
      return 'Lượt 2 chỉ cột sáng được đánh trực tiếp.'
    if (s.phase === 'battle') {
      if (u.stance === 'defense') return 'Đang thủ. Chỉ đổi thế khi chuẩn bị.'
      return s.players[1].field.some(Boolean)
        ? 'Chọn mục tiêu viền đỏ. Bẫy có thể đổi kết quả.'
        : 'Chạm chân dung đối thủ để đánh trực tiếp.'
    }
    if (canStrike(s, item.lane)) {
      return u.entered === s.turn
        ? 'Vừa vào sân. Có thể tấn công, chưa thể đổi thế.'
        : u.rotated === s.turn
          ? 'Đã đổi thế. Có thể tấn công.'
          : 'Có thể đổi thế hoặc vào chiến đấu.'
    }
    if (u.entered === s.turn) return 'Quái vừa vào sân. Chưa thể đổi thế.'
    if (u.rotated === s.turn) return 'Đã đổi thế lượt này.'
    return 'Có thể đổi thế một lần trước khi chiến đấu.'
  }
  if (s.phase === 'battle')
    return options.some((a) => a.type === 'attack')
      ? 'Chọn quái có dấu kiếm để tấn công.'
      : 'Đã hết đòn đánh. Hãy kết lượt.'
  if (options.length === 1) return 'Không còn hành động. Hãy kết lượt.'
  if (s.turn === 1)
    return s.players[0].field.some(Boolean)
      ? 'Lượt 1 chưa được tấn công. Có thể đặt bẫy hoặc dùng phép.'
      : 'Chạm hoặc kéo một lá sáng vào sân.'
  if (s.turn === 2 && !s.players[1].field.some(Boolean))
    return 'Lượt 2 chỉ cột sáng được đánh trực tiếp.'
  return options.some((m) => m.type === 'battle')
    ? 'Chuẩn bị xong? Vào chiến đấu để chọn đòn.'
    : 'Chọn lá trên tay hoặc quái trên sân.'
}

export function forecast(s: Match, move: Extract<Play, { type: 'attack' }>) {
  const atk = stats(s, s.active, move.lane).atk
  const foe = other(s.active)
  if (move.target === null) return '−' + atk + ' LP'
  const opp = stats(s, foe, move.target)
  const defense = s.players[foe].field[move.target]?.stance === 'defense'
  const diff = atk - (defense ? opp.def : opp.atk)
  if (!diff) return defense ? 'Hòa' : 'Cùng vỡ'
  if (diff < 0) return 'Mất ' + -diff
  return defense ? 'Phá thủ' : '−' + diff + ' LP'
}
