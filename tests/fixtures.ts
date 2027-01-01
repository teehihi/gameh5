import { newMatch, play } from '../src/engine/match'
import type { Match, Stance, Unit } from '../src/engine/model'
import { handMoves } from '../src/engine/rules'

export const fresh = (seed = 1) =>
  newMatch({ seats: [{ faction: 'moon' }, { faction: 'wild' }], seed, now: 0 })
export const unit = (id: string, uid: number, stance: Stance = 'attack'): Unit => ({
  id,
  uid,
  stance,
  entered: 1,
  rotated: 0,
  attacked: 0,
  modifiers: [],
})
export function give(s: Match, ...ids: string[]) {
  s.players[s.active].hand = ids.map((id, i) => ({ id, uid: 100 + i }))
  return s
}
export function use(s: Match, uid: number) {
  return play(s, handMoves(s, uid)[0])
}
export function duel(enemy: string | null, stance: Stance = 'attack') {
  const s = fresh()
  s.turn = 5 // tide at inner-left (index 1); test fixtures avoid it
  s.phase = 'battle'
  s.players[0].field[0] = unit('wild-long', 200)
  if (enemy) s.players[1].field[2] = unit(enemy, 201, stance)
  return s
}
export const attack = (s: Match, target: number | null = 2) =>
  play(s, { type: 'attack', lane: 0, target })
