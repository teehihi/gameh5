import { catalog, starters, validateDeck, type Alter, type Card, type Trap } from './catalog'
import {
  LIFE,
  LANES,
  SLOTS,
  OPENING,
  TURN_MS,
  filled,
  laneName,
  other,
  tide,
  title,
  type Action,
  type Entry,
  type HandMove,
  type Instance,
  type Match,
  type Player,
  type Reason,
  type Rules,
  type Seat,
  type Setup,
  type Unit,
} from './model'
import { legal, nextStance, stats } from './rules'

function copy(s: Match): Match {
  const clone = (p: Player): Player => ({
    ...p,
    hand: [...p.hand],
    deck: [...p.deck],
    grave: [...p.grave],
    back: [...p.back],
    field: p.field.map((u) => u && { ...u, modifiers: [...u.modifiers] }),
  })
  return {
    ...s,
    revision: s.revision + 1,
    players: [clone(s.players[0]), clone(s.players[1])],
    log: [...s.log],
  }
}
function emit(s: Match, seat: Seat, type: Entry['type'], text: string, detail: Partial<Entry> = {}) {
  s.log.push({ seat, turn: s.turn, type, text, ...detail })
}

// The seed belongs to the host, never to a UI callback. Replaying the same inputs
// (including timestamps) produces the same state on a server or in a browser.
function shuffle(list: string[], seed: number) {
  const result = [...list]
  let x = seed | 0
  for (let i = result.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    const j = Math.floor((x / 4294967296) * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
function makePlayer({ faction, list = starters(faction) }: Setup, seat: Seat, seed: number): Player {
  const error = validateDeck(list, faction)
  if (error) throw new Error(error)
  const deck = shuffle(list, seed ^ (seat === 0 ? 0x72ace81d : 0xa136590f)).map((id, i) => ({
    id,
    uid: i * 2 + seat,
  }))
  return {
    faction,
    lp: LIFE,
    hand: deck.splice(0, OPENING),
    deck,
    grave: [],
    field: Array(LANES).fill(null),
    back: Array(SLOTS).fill(null),
    timeouts: 0,
  }
}

export function newMatch({ seats, first = 0, seed, now }: Rules): Match {
  if (!Number.isFinite(now) || !Number.isSafeInteger(seed))
    throw new Error('Thiếu thời gian hoặc hạt xáo bài.')
  const s: Match = {
    players: [makePlayer(seats[0], 0, seed), makePlayer(seats[1], 1, seed)],
    turn: 1,
    active: first,
    phase: 'prepare',
    normalUsed: false,
    spells: 0,
    expires: now + TURN_MS,
    lastTime: now,
    revision: 0,
    log: [],
    result: null,
  }
  emit(
    s,
    first,
    'start',
    'Mỗi bên nhận 5 lá và 4.000 LP. Bên đi trước không rút thêm và không tấn công lượt 1.',
  )
  emit(s, first, 'prepare', 'Chuẩn bị • Cột Triều ở ' + laneName(tide(s.turn)) + '.')
  return s
}

function finish(s: Match, loser: Seat, reason: Reason) {
  if (s.result) return
  s.result = { winner: other(loser), reason }
  s.phase = 'finished'
  const reasons: Record<Reason, string> = {
    lp: 'LP về 0.',
    deck: 'Không còn bài để rút.',
    timeout: 'Hai lượt liên tiếp hết giờ.',
    resign: 'Đã đầu hàng.',
    disconnect: 'Quá thời hạn kết nối lại.',
  }
  emit(s, loser, 'finish', reasons[reason])
}

function draw(s: Match, seat: Seat, n = 1) {
  const p = s.players[seat]
  for (let i = 0; i < n; i++) {
    const card = p.deck.shift()
    if (!card) {
      finish(s, seat, 'deck')
      return
    }
    p.hand.push(card)
    emit(s, seat, 'draw', 'Rút 1 lá.')
  }
}
function heal(s: Match, seat: Seat, amount: number) {
  const p = s.players[seat],
    value = Math.min(amount, LIFE - p.lp)
  if (value <= 0) return
  p.lp += value
  emit(s, seat, 'heal', 'Hồi ' + value + ' LP.', { amount: value })
}
function damage(s: Match, seat: Seat, amount: number) {
  if (amount <= 0) return
  const p = s.players[seat],
    value = Math.min(p.lp, amount)
  p.lp -= value
  emit(s, seat, 'damage', 'Mất ' + value + ' LP, còn ' + p.lp + '.', { amount: value })
  if (!p.lp) finish(s, seat, 'lp')
}
function change(s: Match, seat: Seat, lane: number, mod: Alter, source: string) {
  const u = s.players[seat].field[lane]!
  u.modifiers.push({ op: 'alter', atk: mod.atk, def: mod.def, duration: mod.duration, source })
  const sign = (n: number) => (n > 0 ? '+' + n : String(n))
  const parts = [mod.atk ? sign(mod.atk) + ' ATK' : '', mod.def ? sign(mod.def) + ' DEF' : ''].filter(
    Boolean,
  )
  emit(
    s,
    seat,
    'boost',
    catalog[u.id].name +
      ' ' +
      parts.join(', ') +
      (mod.duration === 'turn' ? ' hết lượt.' : ' khi còn trên sân.'),
    { lane, card: u.id },
  )
}
function rotate(s: Match, seat: Seat, lane: number) {
  const u = s.players[seat].field[lane]!
  u.stance = nextStance(u)
  u.rotated = s.turn
  emit(s, seat, 'shift', catalog[u.id].name + ' chuyển sang ' + title(u.stance).toLowerCase() + '.', {
    lane,
    card: u.id,
  })
}

function discard(p: Player, { id, uid }: Instance) {
  p.grave.push({ id, uid })
}
function removeSupport(s: Match, seat: Seat, slot: number, log = true) {
  const p = s.players[seat],
    b = p.back[slot]!
  discard(p, b)
  p.back[slot] = null
  if (log) emit(s, seat, 'break', catalog[b.id].name + ' rời hàng sau.', { slot, card: b.id })
}
function destroy(s: Match, seat: Seat, lane: number) {
  const p = s.players[seat],
    u = p.field[lane]!
  discard(p, u)
  p.field[lane] = null
  emit(s, seat, 'break', catalog[u.id].name + ' bị phá hủy.', { lane, card: u.id })
}

// One reaction per event. The oldest legal trap resolves first (leftmost if tied).
function trigger(s: Match, seat: Seat, eligible: (a: Trap['ability']) => boolean) {
  const p = s.players[seat]
  let index = -1,
    oldest = s.turn
  let trap: Trap | undefined
  for (let i = 0; i < p.back.length; i++) {
    const b = p.back[i]
    if (!b || b.placed >= oldest) continue
    const c = catalog[b.id]
    if (c.kind !== 'trap' || !eligible(c.ability)) continue
    index = i
    oldest = b.placed
    trap = c
  }
  if (!trap) return null
  emit(s, seat, 'trap', 'Lật ' + trap.name + '.', { slot: index, card: trap.id })
  removeSupport(s, seat, index, false)
  return trap
}

function gain(s: Match, seat: Seat, e: { draw: number; heal: number }) {
  if (e.draw) draw(s, seat, e.draw)
  if (!s.result) heal(s, seat, e.heal)
}

function onSummon(s: Match, move: Extract<HandMove, { type: 'summon' }>, instance: Instance, c: Card) {
  if (c.kind !== 'unit') throw new Error('Không phải quái.')
  const seat = s.active
  const { mode, stance, lane } = move
  const u: Unit = { ...instance, entered: s.turn, attacked: 0, rotated: 0, modifiers: [], stance }
  s.players[seat].field[lane] = u
  if (mode === 'normal') s.normalUsed = true
  emit(
    s,
    seat,
    'summon',
    (mode === 'normal' ? 'Gọi thường ' : 'Gọi đặc biệt ') +
      c.name +
      ' • ' +
      title(stance) +
      ' • ' +
      laneName(lane) +
      '.',
    { lane, card: c.id },
  )
  if (c.ability.when === 'summoned') gain(s, seat, c.ability.effect)
  if (mode !== 'special' || s.result) return
  const trap = trigger(
    s,
    other(seat),
    (a) => a.when === 'special' && (a.effect.op !== 'rotate' || stance === 'attack'),
  )
  if (trap?.ability.when === 'special') {
    const a = trap.ability
    if (a.effect.op === 'rotate') rotate(s, seat, lane)
    else change(s, seat, lane, a.effect, trap.id)
  }
}

function playFromHand(s: Match, move: HandMove) {
  const seat = s.active,
    foe = other(seat)
  const p = s.players[seat]
  const [instance] = p.hand.splice(
    p.hand.findIndex((x) => x.uid === move.uid),
    1,
  )
  const c = catalog[instance.id]
  if (move.type === 'summon') return onSummon(s, move, instance, c)
  if (c.kind === 'spell') s.spells++
  if (move.type === 'place') {
    p.back[move.slot] = { ...instance, placed: s.turn }
    if (c.kind === 'trap') emit(s, seat, 'set', 'Đặt úp một bẫy.', { slot: move.slot })
    else emit(s, seat, 'spell', 'Duy trì ' + c.name + '.', { card: c.id, slot: move.slot })
    return
  }
  if (c.kind !== 'spell' || c.ability.when !== 'played') throw new Error('Không phải phép tức thì.')
  discard(p, instance)
  emit(s, seat, 'spell', 'Dùng ' + c.name + '.', { card: c.id, target: move.target })
  const e = c.ability.effect
  switch (e.op) {
    case 'gain':
      return gain(s, seat, e)
    case 'break':
      return removeSupport(s, foe, move.target!)
    case 'rotate':
      return rotate(s, foe, move.target!)
    case 'alter':
      if (e.target === 'allies') {
        p.field.forEach((u, lane) => {
          if (u) change(s, seat, lane, e, c.id)
        })
      } else change(s, e.target === 'ally' ? seat : foe, move.target!, e, c.id)
  }
}

function strike(s: Match, lane: number, target: number | null) {
  const seat = s.active,
    foe = other(seat)
  const attacker = s.players[seat].field[lane]!
  const defender = target === null ? null : s.players[foe].field[target]!
  const name = catalog[attacker.id].name
  attacker.attacked = s.turn
  emit(
    s,
    seat,
    'attack',
    name + (defender ? ' đánh ' + catalog[defender.id].name : ' tấn công trực tiếp') + '.',
    { lane, target, card: attacker.id },
  )
  const trap = trigger(
    s,
    foe,
    (a) => a.when === 'attack' || a.when === (defender ? 'targeted' : 'direct'),
  )
  const a = trap?.ability
  if (a?.when === 'direct' || a?.when === 'attack') {
    emit(s, foe, 'cancel', 'Chặn đòn đánh.')
    heal(s, foe, a.effect.heal)
    return
  }
  if (trap && a?.when === 'targeted') {
    const toSelf = a.effect.target === 'defender'
    change(s, toSelf ? foe : seat, toSelf ? target! : lane, a.effect, trap.id)
  }

  // Read both numbers once, after the reaction and before either unit leaves.
  const { atk } = stats(s, seat, lane)
  if (target === null || !defender) return damage(s, foe, atk)
  const blocking = defender.stance === 'defense'
  const opp = stats(s, foe, target)
  const delta = atk - (blocking ? opp.def : opp.atk)
  if (blocking) {
    if (delta > 0) destroy(s, foe, target)
    else if (delta < 0) damage(s, seat, -delta)
    else emit(s, foe, 'bounce', 'Thủ hòa, không quái nào bị phá hủy.')
  } else {
    if (delta >= 0) destroy(s, foe, target)
    if (delta <= 0) destroy(s, seat, lane)
    if (delta !== 0) damage(s, delta > 0 ? foe : seat, Math.abs(delta))
  }
}

function endTurn(s: Match, now: number, timeout = false) {
  const seat = s.active
  const p = s.players[seat]
  p.timeouts = timeout ? p.timeouts + 1 : 0
  if (timeout) {
    emit(s, seat, 'timeout', 'Hết giờ, tự kết thúc lượt.')
    if (p.timeouts >= 2) return finish(s, seat, 'timeout')
  }
  for (const player of s.players)
    for (const unit of filled(player.field)) {
      unit.modifiers = unit.modifiers.filter((m) => m.duration === 'field')
    }
  emit(s, seat, 'end', 'Kết thúc lượt.')
  s.turn++
  s.active = other(seat)
  s.normalUsed = false
  s.spells = 0
  s.expires = now + TURN_MS
  draw(s, s.active)
  if (s.result) return
  s.phase = 'prepare'
  emit(s, s.active, 'prepare', 'Chuẩn bị • Cột Triều ở ' + laneName(tide(s.turn)) + '.')
}

function checkTime(s: Match, now: number) {
  if (!Number.isFinite(now) || now < s.lastTime) throw new Error('Mốc thời gian không hợp lệ.')
}
export function tick(s: Match, now: number): Match {
  checkTime(s, now)
  if (s.result || now < s.expires) return s
  const out = copy(s)
  while (!out.result && now >= out.expires) {
    out.lastTime = out.expires
    endTurn(out, out.expires, true)
  }
  return out
}

export function forfeit(s: Match, seat: Seat, now: number, reason: 'resign' | 'disconnect'): Match {
  const out = tick(s, now)
  if (out.result) return out
  const next = copy(out)
  next.lastTime = now
  finish(next, seat, reason)
  return next
}

function matches(candidate: Action, move: Action) {
  const keys = Object.keys(candidate) as (keyof Action)[]
  return keys.length === Object.keys(move).length && keys.every((k) => candidate[k] === move[k])
}

// Single authoritative command boundary. A stale or out-of-turn input never advances play.
export function submit(s: Match, seat: Seat, revision: number, action: Action, now: number): Match {
  const time = tick(s, now)
  if (time !== s) return time
  if (s.result || s.revision !== revision || s.active !== seat)
    throw new Error('Sai lượt hoặc phiên bản trận.')
  if (action.type === 'resign') return forfeit(s, seat, now, 'resign')
  const move = legal(s).find((candidate) => matches(candidate, action))
  if (!move) throw new Error('Hành động không hợp lệ.')
  const next = copy(s)
  next.lastTime = now
  switch (move.type) {
    case 'summon':
    case 'cast':
    case 'place':
      playFromHand(next, move)
      break
    case 'shift':
      rotate(next, seat, move.lane)
      break
    case 'dismiss':
      removeSupport(next, seat, move.slot)
      break
    case 'battle':
      next.phase = 'battle'
      emit(next, seat, 'battle', 'Bắt đầu chiến đấu.')
      break
    case 'attack':
      strike(next, move.lane, move.target)
      break
    case 'end':
      endTurn(next, now)
  }
  return next
}

export const play = (s: Match, move: Action, now = s.lastTime) =>
  submit(s, s.active, s.revision, move, now)
