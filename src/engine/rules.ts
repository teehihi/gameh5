import { catalog, type Aura, type Card, type Special, type Spell } from './catalog'
import {
  filled,
  indices,
  other,
  tide,
  TIDE_BONUS,
  LANES,
  SLOTS,
  type HandMove,
  type Match,
  type Play,
  type Seat,
  type Unit,
} from './model'

export const specialText: Record<Special, string> = {
  never: 'Không thể gọi đặc biệt.',
  company: 'Có một quái khác bên mình.',
  guard: 'Có quái bên mình đang thủ.',
  spell: 'Đã dùng phép trong lượt này.',
  support: 'Hàng sau bên mình có ít nhất một lá.',
  outnumbered: 'Số quái bên mình ít hơn đối thủ.',
  spent: 'Khu đã dùng bên mình có ít nhất hai lá.',
  tide: 'Có quái bên mình ở Cột Triều.',
  injured: 'LP bên mình thấp hơn đối thủ.',
}
export function canSpecial(s: Match, test: Special) {
  const me = s.players[s.active],
    them = s.players[other(s.active)]
  switch (test) {
    case 'company':
      return me.field.some(Boolean)
    case 'guard':
      return me.field.some((u) => u?.stance === 'defense')
    case 'spell':
      return s.spells > 0
    case 'support':
      return me.back.some(Boolean)
    case 'outnumbered':
      return filled(me.field).length < filled(them.field).length
    case 'spent':
      return me.grave.length >= 2
    case 'tide':
      return !!me.field[tide(s.turn)]
    case 'injured':
      return me.lp < them.lp
    case 'never':
      return false
  }
}

function factor(s: Match, owner: Seat, lane: number, scale: Aura['scale']) {
  const p = s.players[owner]
  switch (scale) {
    case 'one':
      return 1
    case 'allies':
      return filled(p.field).length - 1
    case 'guard':
      return Number(p.field.some((u, i) => i !== lane && u?.stance === 'defense'))
    case 'spell':
      return Number(s.active === owner && s.spells > 0)
    case 'supports':
      return filled(p.back).length
    case 'tide':
      return Number(tide(s.turn) === lane)
    case 'alone':
      return Number(filled(p.field).length === 1)
    case 'defending':
      return Number(s.active !== owner)
    case 'spent':
      return Math.min(3, p.grave.length)
  }
}

type StatPart = {
  kind: 'tide' | 'turn' | 'field' | 'present' | 'minimum'
  source?: string
  atk: number
  def: number
}
// The detailed view and combat use exactly the same calculation. Only allocate
// a breakdown for a player who requests one, never for the AI simulation.
function computeStats(s: Match, owner: Seat, lane: number, parts?: StatPart[]) {
  const p = s.players[owner],
    u = p.field[lane]
  if (!u) throw new Error('Ô trống.')
  const c = catalog[u.id]
  if (c.kind !== 'unit') throw new Error('Sai loại quái.')
  const bonus = tide(s.turn) === lane ? TIDE_BONUS : 0
  if (bonus) parts?.push({ kind: 'tide', atk: bonus, def: bonus })
  let atk = c.atk + bonus,
    def = c.def + bonus
  for (const mod of u.modifiers) {
    atk += mod.atk
    def += mod.def
    parts?.push({ kind: mod.duration, source: mod.source, atk: mod.atk, def: mod.def })
  }
  for (const source of [...p.field, ...p.back]) {
    if (!source) continue
    const ability = catalog[source.id].ability
    if (ability.when !== 'present') continue
    const a = ability.effect
    if ((a.target === 'self' && source.uid !== u.uid) || (a.target === 'others' && source.uid === u.uid))
      continue
    const n = factor(s, owner, lane, a.scale)
    atk += a.atk * n
    def += a.def * n
    if (n) parts?.push({ kind: 'present', source: source.id, atk: a.atk * n, def: a.def * n })
  }
  if (atk < 0 || def < 0)
    parts?.push({ kind: 'minimum', atk: Math.max(0, -atk), def: Math.max(0, -def) })
  return { atk: Math.max(0, atk), def: Math.max(0, def) }
}

export const stats = (s: Match, owner: Seat, lane: number) => computeStats(s, owner, lane)
export function explainStats(s: Match, owner: Seat, lane: number) {
  const parts: StatPart[] = []
  return { ...computeStats(s, owner, lane, parts), parts }
}

export const nextStance = (u: Unit) => (u.stance === 'attack' ? 'defense' : 'attack')
export function canShift(s: Match, u: Unit) {
  return s.phase === 'prepare' && u.entered < s.turn && u.rotated < s.turn && u.attacked < s.turn
}

export function spellTargets(s: Match, c: Spell): (number | null)[] {
  if (c.ability.when !== 'played') return []
  const e = c.ability.effect
  const mine = s.players[s.active],
    theirs = s.players[other(s.active)]
  if (e.op === 'gain') return [null]
  switch (e.target) {
    case 'ally':
      return indices(mine.field)
    case 'allies':
      return mine.field.some(Boolean) ? [null] : []
    case 'enemy':
      return indices(theirs.field)
    case 'support':
      return indices(theirs.back)
  }
}

export function handMoves(s: Match, uid: number): HandMove[] {
  if (s.phase !== 'prepare') return []
  const p = s.players[s.active]
  const inHand = p.hand.find((x) => x.uid === uid)
  if (!inHand) return []
  const c = catalog[inHand.id]
  if (c.kind === 'unit') {
    const modes: ('normal' | 'special')[] = []
    if (canSpecial(s, c.summon.special)) modes.push('special')
    if (c.summon.normal && !s.normalUsed) modes.push('normal')
    return modes.flatMap((mode) =>
      indices(p.field, true).flatMap((lane) =>
        (['attack', 'defense'] as const).map((stance) => ({
          type: 'summon' as const,
          uid,
          lane,
          stance,
          mode,
        })),
      ),
    )
  }
  if (c.kind === 'trap' || c.ability.when === 'present') {
    if (c.kind === 'spell' && p.back.some((slot) => slot?.id === c.id)) return []
    return indices(p.back, true).map((slot) => ({ type: 'place', uid, slot }))
  }
  return spellTargets(s, c).map((target) => ({ type: 'cast', uid, target }))
}

export function unavailable(s: Match, c: Card) {
  if (s.phase === 'finished') return 'Trận đã kết thúc.'
  if (s.phase === 'battle') return 'Chỉ dùng bài trên tay khi chuẩn bị.'
  const p = s.players[s.active]
  if (c.kind === 'unit') {
    if (p.field.every(Boolean)) return 'Đã đầy ' + LANES + ' ô quái.'
    if (c.summon.normal && s.normalUsed && c.summon.special === 'never')
      return 'Đã dùng lượt triệu hồi thường.'
    return (
      (s.normalUsed && c.summon.normal ? 'Đã gọi thường. ' : '') +
      'Điều kiện gọi đặc biệt • ' +
      specialText[c.summon.special]
    )
  }
  if (c.kind === 'trap' || c.ability.when === 'present') {
    if (c.kind === 'spell' && p.back.some((x) => x?.id === c.id)) return 'Phép này đã có trên sân.'
    return 'Đã đầy ' + SLOTS + ' ô phép và bẫy.'
  }
  const e = c.ability.effect
  if (e.op === 'break') return 'Đối thủ chưa có phép hoặc bẫy trên sân.'
  if ('target' in e && e.target === 'enemy') return 'Đối thủ chưa có quái.'
  return 'Cần một quái bên mình.'
}

// Opening mist only affects direct attacks on turn two. Monsters can always be targeted.
export const mistBlocks = (s: Match, lane: number) =>
  s.turn === 2 && lane !== tide(s.turn) && !s.players[other(s.active)].field.some(Boolean)

// Applies to entering battle and to choosing an attacker once in battle.
export function canStrike(s: Match, lane: number): boolean {
  const u = s.players[s.active].field[lane]
  return !s.result && s.turn > 1 && u?.stance === 'attack' && u.attacked < s.turn && !mistBlocks(s, lane)
}

export function legal(s: Match): Play[] {
  if (s.result) return []
  const p = s.players[s.active]
  const choices: Play[] = []
  if (s.phase === 'prepare') {
    for (const card of p.hand) choices.push(...handMoves(s, card.uid))
    p.field.forEach((u, lane) => {
      if (u && canShift(s, u)) choices.push({ type: 'shift', lane })
    })
    p.back.forEach((b, slot) => {
      if (b && catalog[b.id].kind === 'spell') choices.push({ type: 'dismiss', slot })
    })
    if (p.field.some((_, lane) => canStrike(s, lane))) choices.push({ type: 'battle' })
  } else {
    const targets: (number | null)[] = indices(s.players[other(s.active)].field)
    if (!targets.length) targets.push(null)
    p.field.forEach((_, lane) => {
      if (canStrike(s, lane))
        for (const target of targets) choices.push({ type: 'attack', lane, target })
    })
  }
  choices.push({ type: 'end' })
  return choices
}
