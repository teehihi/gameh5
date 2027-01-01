import { describe, expect, it } from 'vitest'
import { strict as assert } from 'node:assert'
import { catalog, factions } from '../src/engine/catalog'
import { newMatch, play } from '../src/engine/match'
import { TURN_MS, LIFE, other, tide, filled, type Match } from '../src/engine/model'
import { explainStats, legal, stats } from '../src/engine/rules'
import { GRACE_MS, settle, type Presence } from '../src/engine/session'
import { attack, duel, fresh, give, unit, use } from './fixtures'

describe('timing and source interactions', () => {
  it('re-evaluates the opening mist after the last defender is destroyed in either order', () => {
    const s = duel('moon-tho', 'attack')
    s.turn = 2
    const lane = tide(s.turn)
    s.players[1].field[lane] = s.players[1].field[2]
    s.players[1].field[2] = null
    s.players[0].field[lane] = unit('wild-long', 300)
    // Both opposing units in the right lane receive the same +200.
    expect(stats(s, 1, lane).atk).toBe(750 + 200)
    expect(stats(s, 0, lane).atk).toBe(1500 + 200)
    const a = attack(s, lane)
    expect(legal(a)).toContainEqual({ type: 'attack', lane, target: null })
    expect(a.players[1].lp).toBe(4000 - (1500 - 950))
    expect(play(a, { type: 'attack', lane, target: null }).players[1].lp).toBe(1750)
    const b = play(s, { type: 'attack', lane, target: lane })
    expect(b.players[1].lp).toBe(4000 - (1700 - 950))
    expect(legal(b)).toEqual([{ type: 'end' }])
    expect(() => attack(b, null)).toThrow()
  })
  it('does not spend a special-attack reaction on a unit entering in defense', () => {
    const s = give(fresh(), 'wild-ly', 'wild-loc')
    s.turn = 4
    s.players[0].field[2] = unit('wild-ho', 91)
    s.players[1].back[0] = { id: 'wild-gai', uid: 65, placed: 2 }
    const a = play(s, { type: 'summon', uid: 100, stance: 'defense', mode: 'special', lane: 0 })
    expect(a.players[1].back[0]?.id).toBe('wild-gai')
    const b = use(a, 101)
    expect(b.players[1].back[0]).toBeNull()
    expect(b.players[0].field[1]?.stance).toBe('defense')
    expect(legal(b)).not.toContainEqual({ type: 'shift', lane: 1 })
  })
  it('drops a spent support before calculating ATK for later attackers', () => {
    const s = duel('gear-khoi')
    s.players[0].field[1] = unit('wild-long', 91)
    s.players[1].back[0] = { id: 'gear-neo', uid: 65, placed: 2 }
    expect(stats(s, 1, 2).atk).toBe(1600)
    const t = attack(s)
    expect(t.players[0].field[0]?.attacked).toBe(s.turn)
    expect(stats(t, 1, 2).atk).toBe(1450)
    const u = play(t, { type: 'attack', lane: 1, target: 2 })
    expect(u.players[1].lp).toBe(3750)
    expect(u.players[1].field[2]).toBeNull()
  })
  it('counts tide and a tide-scaled aura once each and removes both when the tide leaves', () => {
    const s = fresh()
    s.players[0].field[tide(1)] = unit('sun-cung', 90)
    const detail = explainStats(s, 0, tide(1))
    expect(detail.parts.map((m) => m.source ?? m.kind)).toEqual(['tide', 'sun-cung'])
    expect(stats(s, 0, tide(1))).toEqual({ atk: 1650, def: 1600 })
    expect(explainStats(play(s, { type: 'end' }), 0, tide(1)).parts).toEqual([])
  })
  it('keeps an earlier match outcome at a simultaneous disconnect and turn deadline', () => {
    const s = fresh()
    s.players[1].deck = []
    const session: Presence = { match: s, away: [TURN_MS - GRACE_MS, null] }
    expect(settle(session, TURN_MS).match.result).toEqual({ winner: 0, reason: 'deck' })
    expect(settle({ ...session, match: fresh() }, TURN_MS).match.result).toEqual({
      winner: 1,
      reason: 'disconnect',
    })
  })
})

function fingerprint(s: Match) {
  return s.players.map((p) =>
    [...p.deck, ...p.hand, ...p.grave, ...filled(p.field), ...filled(p.back)]
      .map((c) => c.uid + '_' + c.id)
      .sort()
      .join('|'),
  )
}

it('preserves card identity and public stat arithmetic across 160 non-greedy legal games', () => {
  // A repeatable stream of exploratory choices exercises branches the heuristic AI avoids.
  let cursor = 1234567
  const pick = (n: number) => {
    cursor = (Math.imul(1664525, cursor) + 1013904223) >>> 0
    return Math.floor((cursor / 4294967296) * n)
  }
  for (const a of factions)
    for (const b of factions)
      for (let i = 0; i < 10; i++) {
        let match = newMatch({
          seats: [{ faction: a }, { faction: b }],
          seed: pick(2 ** 32),
          first: i % 2 ? 1 : 0,
          now: 0,
        })
        const ids = fingerprint(match)
        while (!match.result) {
          assert(match.turn <= 40 && match.revision < 750)
          const moves = legal(match)
          assert(moves.length && moves[moves.length - 1].type === 'end')
          for (const seat of [match.active, other(match.active)]) {
            const p = match.players[seat]
            assert(p.lp > 0 && p.lp <= LIFE)
            p.field.forEach((u, lane) => {
              if (!u) return
              const c = catalog[u.id]
              assert(c.kind === 'unit')
              const detail = explainStats(match, seat, lane)
              for (const key of ['atk', 'def'] as const) {
                assert(detail[key] >= 0)
                assert.equal(
                  detail.parts.reduce((v, m) => v + m[key], c[key]),
                  detail[key],
                )
              }
            })
          }
          const next = play(match, moves[pick(moves.length)])
          assert.equal(next.revision, match.revision + 1)
          assert.deepEqual(fingerprint(next), ids)
          match = next
        }
        assert.deepEqual(legal(match), [])
        assert(match.turn > 1 && match.turn <= 40)
      }
}, 20000)
