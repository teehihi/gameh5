import { catalog, type Card } from './catalog'
import { filled, indices, other, tide, LANES, type Match, type Play } from './model'
import { legal, stats } from './rules'

// Small deterministic policy. Only own hand and board information are evaluated.
// Never preview an attack through the engine: that would inspect a face-down trap.
export function choose(s: Match): Play {
  if (s.result) throw new Error('Trận đã kết thúc.')
  const seat = s.active,
    foe = other(seat)
  const me = s.players[seat],
    enemy = s.players[foe]
  const options = legal(s)
  const mine = indices(me.field).map((i) => ({
    ...stats(s, seat, i),
    stance: me.field[i]!.stance,
    lane: i,
  }))
  const theirs = indices(enemy.field).map((i) => ({
    ...stats(s, foe, i),
    stance: enemy.field[i]!.stance,
    lane: i,
  }))
  const maxAtk = Math.max(0, ...theirs.map((u) => u.atk))
  const required = theirs.map((u) => (u.stance === 'defense' ? u.def : u.atk))
  const hand = new Map<number, Card>(me.hand.map((x) => [x.uid, catalog[x.id]]))
  const needsGuard =
    me.hand.some((x) => {
      const c = catalog[x.id]
      return c.kind === 'unit' && c.summon.special === 'guard'
    }) && !mine.some((u) => u.stance === 'defense')
  function score(move: Play): number {
    switch (move.type) {
      case 'end':
        return 0
      case 'dismiss':
        return -1
      case 'battle':
        return 1
      case 'attack': {
        const u = mine.find((x) => x.lane === move.lane)!
        if (move.target === null) return 5000 + u.atk
        const v = theirs.find((x) => x.lane === move.target)!
        const defense = v.stance === 'defense'
        const delta = u.atk - (defense ? v.def : v.atk)
        if (delta < 0 || (defense && delta === 0)) return -1
        if (!defense && delta >= enemy.lp) return 10000
        if (!delta) return 100 + v.atk / 100
        // Prefer using the weakest capable unit to break a guard.
        return 2000 + v.atk / 4 + (defense ? -delta / 3 : delta / 2)
      }
      case 'place':
        return hand.get(move.uid)!.kind === 'spell' ? 4100 : 2900
      case 'cast': {
        const c = hand.get(move.uid)!
        if (c.kind !== 'spell' || c.ability.when !== 'played') return -1
        const effect = c.ability.effect
        if (effect.op === 'break') return 4200
        if (effect.op === 'gain') return me.deck.length > effect.draw ? 3800 : -1
        if (effect.op === 'rotate') {
          const t = theirs.find((x) => x.lane === move.target)!
          const now = t.stance === 'defense' ? t.def : t.atk
          const after = t.stance === 'defense' ? t.atk : t.def
          return now > after ? 600 + (now - after) / 4 : -1
        }
        const max = Math.max(0, ...mine.filter((x) => x.stance === 'attack').map((x) => x.atk))
        if (effect.duration === 'field') return 700 + mine.find((x) => x.lane === move.target)!.atk / 10
        if (s.turn === 1 || !max) return -1
        if (effect.target === 'allies') return 350 + mine.length
        if (effect.target === 'enemy') {
          const t = theirs.find((x) => x.lane === move.target)!
          const n = t.stance === 'defense' ? t.def : t.atk
          return 350 + n / 10 + (n >= max && n + effect.atk < max ? 300 : 0)
        }
        const t = mine.find((x) => x.lane === move.target)!
        if (t.stance === 'defense') return -1
        return 350 + t.atk / 10 + (required.some((n) => t.atk <= n && t.atk + effect.atk > n) ? 300 : 0)
      }
      case 'summon': {
        const c = hand.get(move.uid)!
        if (c.kind !== 'unit') return -1
        if (c.ability.when === 'summoned' && c.ability.effect.draw > me.deck.length) return -1
        const atk = c.atk + (tide(s.turn === 1 ? 2 : s.turn) === move.lane ? 200 : 0)
        const def = c.def + (tide(s.turn + 1) === move.lane ? 200 : 0)
        const canBeat = required.some((n) => atk > n)
        const defend =
          needsGuard ||
          (s.turn === 1 && c.def > c.atk) ||
          (theirs.length > 0 && !canBeat && (maxAtk > atk || def > atk))
        const fit = (move.stance === 'defense') === defend
        if (!fit) return -1
        const quality = (defend ? def : atk) / 4 + (canBeat && !defend ? 150 : 0)
        return 1300 + quality + (move.mode === 'special' ? 500 : 0) + (c.rarity === 'legend' ? 250 : 0)
      }
      case 'shift': {
        const u = mine.find((x) => x.lane === move.lane)!
        if (u.stance === 'defense') {
          if (!theirs.length || required.some((n) => u.atk > n)) return 150 + u.atk / 100
          return -1
        }
        if (!mine.some((x) => x.stance === 'defense') && needsGuard && filled(me.field).length < LANES)
          return 200 + u.def / 100
        return maxAtk > u.atk && !required.some((n) => u.atk >= n) ? 100 : -1
      }
    }
  }
  let best: Play = { type: 'end' },
    value = 0
  for (const option of options) {
    const n = score(option)
    if (n > value) {
      best = option
      value = n
    }
  }
  return best
}
