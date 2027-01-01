import { describe, it, expect } from 'vitest'
import { play } from '../src/engine/match'
import { legal, stats } from '../src/engine/rules'
import { tide, SLOTS } from '../src/engine/model'
import { attack, duel, fresh, give, unit, use } from './fixtures'

describe('combat matrix', () => {
  it.each([
    ['attack', 100, true, false, 0, 100],
    ['attack', 0, false, false, 0, 0],
    ['attack', -100, false, true, 100, 0],
    ['defense', 100, true, false, 0, 0],
    ['defense', 0, true, true, 0, 0],
    ['defense', -100, true, true, 100, 0],
  ] as const)('strike into %s with advantage %i', (stance, diff, aliveA, aliveB, lossA, lossB) => {
    const s = duel('wild-long', stance)
    const value = stance === 'attack' ? stats(s, 1, 2).atk : stats(s, 1, 2).def
    s.players[0].field[0]!.modifiers.push({
      op: 'alter',
      source: 'fixture',
      atk: value + diff - stats(s, 0, 0).atk,
      def: 0,
      duration: 'turn',
    })
    const after = attack(s)
    expect(after.players[0].lp).toBe(4000 - lossA)
    expect(after.players[1].lp).toBe(4000 - lossB)
    expect(!!after.players[0].field[0]).toBe(aliveA)
    expect(!!after.players[1].field[2]).toBe(aliveB)
    expect(after.players[0].grave.length).toBe(Number(!aliveA))
    expect(after.players[1].grave.length).toBe(Number(!aliveB))
    expect(s.players[0].field[0]!.attacked).toBe(0)
  })
  it('blocks a direct attack past any opposing unit and permits it when the last one is gone', () => {
    const s = duel('moon-tho')
    s.players[0].field[1] = unit('moon-an', 303)
    expect(() => attack(s, null)).toThrow()
    const next = attack(s)
    const legalHits = legal(next).filter((m) => m.type === 'attack')
    expect(legalHits).toEqual([{ type: 'attack', lane: 1, target: null }])
    expect(play(next, legalHits[0]).players[1].lp).toBe(next.players[1].lp - stats(next, 0, 1).atk)
  })
  it('permits a unit to strike once per turn, refreshing on a later turn', () => {
    const s = duel(null)
    const t = attack(s, null)
    expect(t.players[1].lp).toBe(4000 - stats(s, 0, 0).atk)
    expect(() => attack(t, null)).toThrow()
    const u = play(play(t, { type: 'end' }), { type: 'end' })
    expect(legal(u)).toContainEqual({ type: 'battle' })
  })
  it('rejects strikes from defense even if another unit opened the battle phase', () => {
    const s = duel(null)
    s.players[0].field[0]!.stance = 'defense'
    expect(() => attack(s, null)).toThrow()
  })
  it('supports the opening mist without limiting attacks on other units', () => {
    const s = duel(null)
    s.turn = 2
    expect(legal(s)).toEqual([{ type: 'end' }])
    s.players[0].field[tide(s.turn)] = unit('wild-long', 700)
    expect(legal(s).filter((m) => m.type === 'attack')).toEqual([
      { type: 'attack', lane: tide(s.turn), target: null },
    ])
    s.players[1].field[2] = unit('moon-tho', 701)
    expect(legal(s).filter((m) => m.type === 'attack')).toHaveLength(2)
    expect(attack(s).phase).toBe('battle')
  })
  it('freezes after defeat, clamps LP at zero, and ends on defensive damage too', () => {
    const s = duel(null)
    s.players[1].lp = 150
    const end = attack(s, null)
    expect(end.players[1].lp).toBe(0)
    expect(end.result).toEqual({ winner: 0, reason: 'lp' })
    expect(legal(end)).toEqual([])
    const t = duel('sun-khien', 'defense')
    t.players[0].lp = 10
    expect(attack(t).result).toEqual({ winner: 1, reason: 'lp' })
  })
  it('does not allow a second preparation phase', () => {
    const s = give(duel(null), 'moon-dan')
    expect(() => use(s, 100)).toThrow()
    expect(legal(s).every((m) => m.type === 'attack' || m.type === 'end')).toBe(true)
  })
})

describe('position and reactions', () => {
  it('allows one position change only from the next friendly prepare phase', () => {
    const s = use(give(fresh(), 'moon-an'), 100)
    const shift = { type: 'shift', lane: 0 } as const
    expect(() => play(s, shift)).toThrow()
    const t = play(play(s, { type: 'end' }), { type: 'end' })
    const u = play(t, shift)
    expect(u.players[0].field[0]?.stance).toBe('defense')
    expect(() => play(u, shift)).toThrow()
    expect(() => play(u, { type: 'battle' })).toThrow()
  })
  it('delays facedown traps until a later turn then fires automatically once', () => {
    const s = use(give(fresh(), 'moon-thuc'), 100)
    expect(s.log.at(-1)).toMatchObject({ type: 'set' })
    const t = play(s, { type: 'end' })
    t.players[1].field[tide(t.turn)] = unit('moon-an', 1000)
    const strike = { type: 'attack', lane: tide(t.turn), target: null } as const
    const u = play(play(t, { type: 'battle' }), strike)
    expect(u.players[0].lp).toBe(4000)
    expect(u.players[0].back[0]).toBeNull()
    expect(u.players[0].grave.at(-1)?.id).toBe('moon-thuc')
    expect(u.players[1].field[tide(t.turn)]?.attacked).toBe(2)
    expect(() => play(u, strike)).toThrow()
    const f = duel(null)
    f.players[1].back[0] = { placed: f.turn, id: 'moon-thuc', uid: 77 }
    expect(attack(f, null).players[1].lp).toBeLessThan(4000)
  })
  it('uses oldest eligible first, left to right on a tie; one trap per attack', () => {
    const s = duel(null)
    s.players[1].back = [
      { id: 'moon-thuc', placed: 2, uid: 81 },
      { id: 'sun-vom', placed: 1, uid: 82 },
      ...Array(SLOTS - 2).fill(null),
    ]
    s.players[1].lp = 3800
    const t = attack(s, null)
    expect(t.players[1].lp).toBe(4000)
    expect(t.players[1].grave).toEqual([{ id: 'sun-vom', uid: 82 }])
    s.players[1].back[0]!.placed = 1
    expect(attack(s, null).players[1].grave[0].id).toBe('moon-thuc')
    s.players[1].back[0]!.id = 'sun-su'
    expect(attack(s, null).players[1].grave[0].id).toBe('sun-vom')
  })
  it('applies target modifiers before comparing, then removes them at end turn', () => {
    const s = duel('wild-long')
    s.players[1].back[0] = { id: 'moon-luoi', placed: 1, uid: 81 }
    const t = attack(s)
    expect(t.players[0].lp).toBe(3400)
    expect(t.players[0].field[0]).toBeNull()
    const u = duel('wild-long')
    u.players[1].back[0] = { id: 'sun-su', placed: 1, uid: 82 }
    const a = attack(u)
    expect(a.players[1].field[2]!.modifiers).toHaveLength(1)
    expect(play(a, { type: 'end' }).players[1].field[2]!.modifiers).toEqual([])
  })
})
