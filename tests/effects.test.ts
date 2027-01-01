import { describe, it, expect } from 'vitest'
import { play } from '../src/engine/match'
import { handMoves, stats } from '../src/engine/rules'
import { filled, LANES, SLOTS } from '../src/engine/model'
import { fresh, give, unit, use } from './fixtures'

describe('summons', () => {
  it('enforces one normal, no arbitrary cap on specials, all five lanes then no sixth', () => {
    const s = give(
      fresh(),
      'wild-ho',
      'wild-long',
      'wild-loc',
      'wild-ly',
      'wild-ly',
      'wild-ly',
      'wild-loc',
    )
    expect(handMoves(s, 102)).toEqual([])
    const t = use(s, 100)
    expect(handMoves(t, 101)).toEqual([])
    const u = use(use(use(use(t, 102), 103), 104), 105)
    expect(filled(u.players[0].field)).toHaveLength(LANES)
    expect(handMoves(u, 106)).toEqual([])
    expect(u.players[0].field[4]?.id).toBe('wild-ly')
    expect(stats(u, 0, 0).atk).toBeGreaterThan(stats(t, 0, 0).atk)
    expect(() =>
      play(u, { type: 'summon', mode: 'special', lane: 4, uid: 106, stance: 'defense' }),
    ).toThrow()
  })
  it('keeps normal available after a special and refuses to fake a leader normal', () => {
    const s = give(fresh(), 'moon-so', 'moon-mien', 'moon-hac', 'moon-an')
    expect(() =>
      play(s, { type: 'summon', uid: 101, lane: 0, mode: 'normal', stance: 'attack' }),
    ).toThrow()
    const t = use(use(s, 100), 101)
    expect(t.normalUsed).toBe(false)
    expect(handMoves(t, 102).filter((a) => a.type === 'summon' && a.mode === 'normal')).toHaveLength(
      (LANES - 1) * 2,
    )
    expect(use(t, 103).normalUsed).toBe(true)
    expect(handMoves(t, 102).filter((a) => a.type === 'summon' && a.mode === 'special')).toHaveLength(
      (LANES - 1) * 2,
    )
  })
  it('requires a guard, then removes its conditional aura when the guard rotates', () => {
    const s = give(fresh(), 'sun-kha')
    s.turn = 3
    s.players[0].field[2] = unit('sun-khien', 70)
    expect(handMoves(s, 100)).toHaveLength(0)
    const t = use(play(s, { type: 'shift', lane: 2 }), 100)
    const before = stats(t, 0, 0).atk
    const u = play(play(t, { type: 'end' }), { type: 'end' })
    expect(stats(play(u, { type: 'shift', lane: 2 }), 0, 0).atk).toBeLessThan(before)
  })
  it('checks the support, spent-card and outnumbered conditions', () => {
    const s = give(fresh(), 'gear-khoi', 'gear-duoi', 'sun-ung', 'gear-neo')
    expect(handMoves(s, 100)).toHaveLength(0)
    const t = use(s, 103)
    expect(handMoves(t, 100)).toHaveLength(LANES * 2)
    t.players[0].grave.push({ id: 'gear-loi', uid: 99 }, { id: 'gear-loi', uid: 98 })
    t.players[1].field[1] = unit('wild-ho', 81)
    for (const uid of [101, 102]) expect(handMoves(t, uid)).toHaveLength(LANES * 4)
  })
  it('applies special-summon traps after entering the field, never to a normal summon', () => {
    const s = give(fresh(), 'wild-ho', 'wild-loc')
    s.turn = 3
    s.players[1].back[0] = { id: 'wild-gai', uid: 71, placed: 2 }
    const t = use(s, 100)
    expect(t.players[1].back[0]).toBeTruthy()
    const u = use(t, 101)
    expect(u.players[0].field[1]!.stance).toBe('defense')
    expect(u.players[1].back[0]).toBeNull()
    t.players[1].back[0] = { id: 'gear-xich', uid: 72, placed: 2 }
    const v = use(t, 101)
    expect(v.players[0].field[1]!.modifiers[0]).toMatchObject({ atk: -450, duration: 'field' })
  })
})

describe('spells', () => {
  it('draws on entry, heals to the LP cap and checks failed draws inside effects', () => {
    const s = give(fresh(), 'gear-tho', 'moon-so')
    s.players[0].lp = 3900
    const t = use(use(s, 100), 101)
    expect(t.players[0].hand).toHaveLength(2)
    expect(t.players[0].lp).toBe(4000)
    s.players[0].deck = []
    expect(use(s, 100).result).toEqual({ winner: 1, reason: 'deck' })
    expect(use(s, 101).result).toEqual({ winner: 1, reason: 'deck' })
  })
  it('requires valid targets and distinguishes turn buffs from field buffs', () => {
    const s = give(fresh(), 'gear-siet', 'gear-loi', 'moon-suot', 'wild-sao')
    expect([100, 101, 102, 103].flatMap((uid) => handMoves(s, uid))).toEqual([])
    s.players[0].field[2] = unit('moon-an', 70)
    expect(() => play(s, { type: 'cast', uid: 100, target: 0 })).toThrow()
    const t = use(use(use(s, 100), 101), 103)
    expect(t.players[0].grave).toHaveLength(3)
    expect(t.players[0].field[2]?.modifiers).toHaveLength(3)
    expect(play(t, { type: 'end' }).players[0].field[2]?.modifiers).toHaveLength(1)
  })
  it('clamps negative stats at zero and handles a spell-driven stance change', () => {
    const s = give(fresh(), 'moon-suot', 'moon-suot', 'wild-sen')
    s.players[1].field[0] = unit('moon-tho', 71)
    const t = use(use(use(s, 100), 101), 102)
    expect(stats(t, 1, 0).atk).toBe(0)
    expect(t.players[1].field[0]?.stance).toBe('defense')
    expect(stats(play(t, { type: 'end' }), 1, 0).atk).toBe(750)
  })
  it('shares five slots, prevents duplicate lasting spells, permits dismissal and destroys facedown cards', () => {
    const s = give(
      fresh(),
      'moon-guong',
      'moon-guong',
      'moon-thuc',
      'moon-luoi',
      'moon-thuc',
      'moon-luoi',
      'moon-thuc',
    )
    s.players[0].field[2] = unit('moon-an', 77)
    const t = use(use(use(use(use(s, 100), 102), 103), 104), 105)
    expect(filled(t.players[0].back)).toHaveLength(SLOTS)
    expect(t.players[0].back[4]?.id).toBe('moon-luoi')
    expect(stats(t, 0, 2).atk - stats(s, 0, 2).atk).toBe(150)
    expect(handMoves(t, 106)).toEqual([])
    expect(() => play(t, { type: 'dismiss', slot: 1 })).toThrow()
    const u = play(t, { type: 'dismiss', slot: 0 })
    expect(stats(u, 0, 2)).toEqual(stats(s, 0, 2))
    expect(handMoves(u, 106)).toHaveLength(1)
    const v = use(give(play(u, { type: 'end' }), 'sun-co'), 100)
    expect(v.players[0].grave.map((x) => x.id)).toEqual(['moon-guong', 'moon-thuc'])
    expect(v.log.some((x) => x.type === 'trap')).toBe(false)
    expect(handMoves(use(s, 100), 101)).toEqual([])
  })
})
