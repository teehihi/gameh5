import { describe, expect, it } from 'vitest'
import { schools, type Faction } from '../src/engine/catalog'
import { newMatch, play } from '../src/engine/match'
import { explainStats, handMoves, legal, stats } from '../src/engine/rules'
import type { Match } from '../src/engine/model'

// These are unmodified five-card hands. Catch any advertised combo that becomes
// illegal when a card, printed condition, deck recipe or engine rule changes.
const lines = [
  { faction: 'moon', seed: 12, place: [0, 0, 2], main: 0, normal: false, expected: [1800, 1300] },
  { faction: 'wild', seed: 16, place: [0, 1, 2], main: 2, normal: true, expected: [1850, 1450] },
  { faction: 'sun', seed: 54, place: [0, 1, 1], main: 1, normal: true, expected: [2500, 1700] },
  { faction: 'gear', seed: 25, place: [0, 1, 1], main: 1, normal: false, expected: [2100, 1950] },
] as const

describe('starter sequences', () => {
  it.each(lines)(
    'plays the advertised $faction sequence through legal commands',
    ({ faction, seed, place, main, normal, expected }) => {
      let s = newMatch({ seats: [{ faction }, { faction: 'wild' }], seed, now: 0 })
      for (const [i, id] of schools[faction].combo.entries()) {
        const uid = s.players[0].hand.find((c) => c.id === id)!.uid
        const action = handMoves(s, uid).find((m) => {
          if (m.type === 'place') return m.slot === place[i]
          if (m.type === 'cast') return m.target === null || m.target === place[i]
          return (
            m.lane === place[i] && m.stance === (faction === 'sun' && i === 0 ? 'defense' : 'attack')
          )
        })
        expect(action).toBeDefined()
        s = play(s, action!)
      }
      expect(s.normalUsed).toBe(normal)
      expect(legal(s)).not.toContainEqual({ type: 'battle' })
      expect(s.players.map((p) => p.lp)).toEqual([4000, 4000])
      expect(stats(s, 0, main)).toEqual({ atk: expected[0], def: expected[1] })
      const detail = explainStats(s, 0, main)
      expect(detail.atk).toBe(expected[0])
      if (faction === 'sun') {
        expect(detail.parts.map((x) => x.source ?? x.kind)).toEqual(['tide', 'sun-kiem', 'sun-kha'])
        expect(stats(play(s, { type: 'end' }), 0, main)).toEqual({ atk: 1700, def: 1500 })
      }
      if (faction === 'gear') {
        const noWorkshop = play(s, { type: 'dismiss', slot: 0 })
        expect(stats(noWorkshop, 0, main)).toEqual({ atk: 1850, def: 1800 })
        expect(stats(play(noWorkshop, { type: 'end' }), 0, main)).toEqual({ atk: 1650, def: 1600 })
      }
    },
  )
})

function opening(faction: Faction, seed: number): Match {
  return newMatch({ seats: [{ faction }, { faction: 'gear' }], seed, now: 0 })
}

it('allows a normal even when a special is possible, without reopening a spent normal', () => {
  const s = opening('moon', 12)
  const so = s.players[0].hand.find((c) => c.id === 'moon-so')!
  const hac = s.players[0].hand.find((c) => c.id === 'moon-hac')!
  const mien = s.players[0].hand.find((c) => c.id === 'moon-mien')!
  expect(handMoves(s, mien.uid)).toEqual([])
  const t = play(s, { type: 'cast', uid: so.uid, target: null })
  const modes = handMoves(t, hac.uid).map((m) => m.type === 'summon' && m.mode)
  expect(new Set(modes)).toEqual(new Set(['special', 'normal']))
  const u = play(t, { type: 'summon', mode: 'normal', uid: hac.uid, stance: 'defense', lane: 1 })
  const v = play(u, { type: 'summon', mode: 'special', uid: mien.uid, stance: 'attack', lane: 2 })
  expect(v.normalUsed).toBe(true)
  expect(v.players[0].field[2]?.id).toBe('moon-mien')
})
