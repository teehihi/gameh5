import { describe, expect, it } from 'vitest'
import { newMatch, play, submit, tick, forfeit } from '../src/engine/match'
import { TURN_MS, tide, LANES, SLOTS } from '../src/engine/model'
import { legal, stats } from '../src/engine/rules'
import { GRACE_MS, presence, settle, viewFor, type Presence } from '../src/engine/session'
import { fresh, give, unit, use } from './fixtures'

describe('turn lifecycle', () => {
  it('deals 5 each, starts at 4000, skips the first draw only, then alternates', () => {
    let s = fresh()
    expect(s.players.map((p) => [p.lp, p.deck.length, p.hand.length])).toEqual([
      [4000, 19, 5],
      [4000, 19, 5],
    ])
    expect(s.phase).toBe('prepare')
    for (const p of s.players) {
      expect(p.field).toEqual(Array(LANES).fill(null))
      expect(p.back).toEqual(Array(SLOTS).fill(null))
    }
    expect(s.turn).toBe(1)
    s = play(s, { type: 'end' })
    expect(s.players.map((p) => p.hand.length)).toEqual([5, 6])
    expect(s.active).toBe(1)
    s = play(s, { type: 'end' })
    expect(s.players.map((p) => p.hand.length)).toEqual([6, 6])
    expect(s.log.slice(-3).map((x) => x.type)).toEqual(['end', 'draw', 'prepare'])
  })
  it('is deterministic, seat-independent and serializable', () => {
    expect(fresh()).toEqual(fresh())
    expect(fresh(2).players[0].deck).not.toEqual(fresh(1).players[0].deck)
    const s = newMatch({
      seats: [{ faction: 'gear' }, { faction: 'sun' }],
      first: 1,
      seed: 0,
      now: 1000,
    })
    const before = JSON.parse(JSON.stringify(s))
    const next = submit(s, 1, 0, { type: 'end' }, 1200)
    expect(s).toEqual(before)
    expect(next).toEqual(play(before, { type: 'end' }, 1200))
    expect(next.players[0].hand).toHaveLength(6)
    expect(next.expires).toBe(1200 + TURN_MS)
  })
  it('forbids battle on the first turn, even for special summons', () => {
    const s = use(use(give(fresh(), 'wild-long', 'wild-loc'), 100), 101)
    expect(legal(s).some((x) => x.type === 'battle')).toBe(false)
    expect(() => play(s, { type: 'battle' })).toThrow()
    expect(() => play(s, { type: 'attack', lane: 0, target: null })).toThrow()
  })
  it('never executes an old, malformed, wrong-seat or out-of-phase command', () => {
    const s = fresh()
    expect(() => submit(s, 1, 0, { type: 'end' }, 0)).toThrow()
    expect(() => submit(s, 0, 2, { type: 'end' }, 0)).toThrow()
    expect(() => play(s, { type: 'end', extra: 1 } as { type: 'end' })).toThrow()
    expect(() => play(s, { type: 'end' }, -1)).toThrow()
    expect(() =>
      play(s, { type: 'summon', uid: 1248, lane: 6, mode: 'normal', stance: 'attack' }),
    ).toThrow()
    const p = use(give(s, 'moon-an'), 100)
    expect(() => submit(p, 0, 0, { type: 'end' }, 0)).toThrow()
    expect(p.normalUsed).toBe(true)
    expect(play(play(p, { type: 'end' }), { type: 'end' }).normalUsed).toBe(false)
  })
  it('loses on an unsuccessful draw, not on drawing the very last card', () => {
    let s = fresh()
    s.players[1].deck.length = 1
    s = play(s, { type: 'end' })
    expect(s.players[1].deck).toHaveLength(0)
    expect(s.result).toBeNull()
    s = play(play(s, { type: 'end' }), { type: 'end' })
    expect(s.result).toEqual({ winner: 0, reason: 'deck' })
    expect(legal(s)).toEqual([])
    expect(() => play(s, { type: 'end' })).toThrow()
  })
  it('rotates the light across both sides and recomputes rather than accumulating it', () => {
    const s = fresh()
    for (const p of s.players) p.field[tide(1)] = unit('moon-an', 54)
    expect([1, 2, 3, 4, 5, 6].map(tide)).toEqual([2, 3, 4, 0, 1, 2])
    expect(stats(s, 0, tide(1))).toEqual({ atk: 1650, def: 1100 })
    expect(stats(s, 1, tide(1))).toEqual(stats(s, 0, tide(1)))
    const t = play(s, { type: 'end' })
    expect(stats(t, 0, tide(1))).toEqual({ atk: 1450, def: 900 })
    expect(stats(s, 0, tide(1))).toEqual({ atk: 1650, def: 1100 })
  })
})
describe('deadlines, presence and perspective', () => {
  it('closes exactly on the deadline and drops late input', () => {
    const s = fresh()
    expect(tick(s, TURN_MS - 1)).toBe(s)
    const t = play(s, { type: 'resign' }, TURN_MS)
    expect(t.active).toBe(1)
    expect(t.players[0].timeouts).toBe(1)
    expect(t.result).toBeNull()
    expect(t.log.some((e) => e.type === 'timeout')).toBe(true)
    expect(tick(t, TURN_MS * 3)).toMatchObject({ result: { winner: 1, reason: 'timeout' } })
  })
  it('resets a personal strike when that side finishes a turn on time', () => {
    let s = tick(fresh(), TURN_MS)
    s = play(s, { type: 'end' })
    s = play(s, { type: 'end' })
    expect(s.players[0].timeouts).toBe(0)
  })
  it('forfeits on resignation even when it is the other seat’s turn', () => {
    expect(forfeit(fresh(), 1, 0, 'resign').result).toEqual({ winner: 0, reason: 'resign' })
  })
  it('allows reconnect within 30 seconds, without extending the turn on retries', () => {
    const initial: Presence = { match: fresh(), away: [null, null] }
    const gone = presence(initial, 1, false, 100)
    const again = presence(gone, 1, false, 500)
    expect(again.away[1]).toBe(100)
    const back = presence(gone, 1, true, GRACE_MS)
    expect(settle(back, GRACE_MS + 101).match.result).toBeNull()
    expect(back.match.expires).toBe(TURN_MS)
    expect(presence(gone, 1, true, GRACE_MS + 100).match.result).toEqual({
      winner: 0,
      reason: 'disconnect',
    })
  })
  it('orders turn and disconnect deadlines by time, even after a delayed update', () => {
    const s = fresh()
    s.players[0].timeouts = 1
    const session: Presence = { match: s, away: [null, TURN_MS - 500] }
    expect(settle(session, TURN_MS * 3).match.result).toEqual({ winner: 1, reason: 'timeout' })
  })
  it('keeps decks hidden, conceals opponent hands and redacts facedown identities', () => {
    const s = use(give(fresh(), 'moon-thuc', 'moon-dan'), 100)
    const v = viewFor(s, 1)
    expect(v.players[0].hand).toBeUndefined()
    expect(v.players[0].handCount).toBe(1)
    expect(v.players[1]).not.toHaveProperty('deck')
    expect(v.players[0].back[0]).toEqual({ hidden: true, placed: 1 })
    expect(v.log.at(-1)).not.toHaveProperty('card')
    expect(viewFor(s, 0).players[0].back[0]).toMatchObject({ id: 'moon-thuc' })
  })
})
