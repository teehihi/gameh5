import { catalog } from '../engine/catalog'
import type { Entry } from '../engine/model'
import type { Cue, TimedCue } from '../ui/soundSynth'

const schoolOf = (event: Entry) => (event.card ? (catalog[event.card]?.faction ?? 'wild') : 'wild')
const effect = (prefix: 'summon' | 'attack' | 'contact' | 'spell', event: Entry): Cue =>
  (prefix + '-' + schoolOf(event)) as Cue
export type CuePlan = { now: TimedCue[]; contact: TimedCue[]; attack: boolean }

/** Map authoritative event entries into a bounded set of sounds. A trap
 * cancel is a different outcome; never synthesize normal hit/LP damage from
 * an expected attack stat. */
export function planDuelAudio(events: Entry[], result?: 'win' | 'end'): CuePlan {
  const now: TimedCue[] = [],
    contact: TimedCue[] = []
  const push = (into: TimedCue[], cue: Cue, ms = 0) => into.push({ cue, ms })
  const attack = events.find((e) => e.type === 'attack')
  const trap = events.find((e) => e.type === 'trap')
  const damage = events.some((e) => e.type === 'damage')
  const heal = events.some((e) => e.type === 'heal')
  const broken = events.some((e) => e.type === 'break')
  if (attack) {
    push(now, effect('attack', attack))
    if (trap) push(now, 'trap', 45)
    if (events.some((e) => e.type === 'cancel')) {
      push(contact, 'guard')
      // A cancelled attack may still heal from its trap. No normal contact,
      // damage or fictional shatter is played without the engine's event.
      if (heal) push(contact, 'heal', 100)
    } else {
      push(contact, effect('contact', attack))
      if (broken) push(contact, 'shatter', 55)
      if (damage) push(contact, 'damage', 110)
      if (heal) push(contact, 'heal', 110)
    }
    if (result) push(contact, result, 280)
    return { now, contact, attack: true }
  }
  const summon = events.find((e) => e.type === 'summon')
  const spell = events.find((e) => e.type === 'spell')
  if (summon) push(now, effect('summon', summon))
  else if (spell) push(now, spell.slot === undefined ? effect('spell', spell) : 'place')
  else if (events.some((e) => e.type === 'set')) push(now, 'place')
  else if (events.some((e) => e.type === 'prepare')) push(now, 'turn')
  else if (events.some((e) => e.type === 'draw')) push(now, 'draw')
  else if (events.some((e) => e.type === 'shift' || e.type === 'battle')) push(now, 'click')
  if (trap) push(now, 'trap', summon ? 180 : 30)
  if (events.some((e) => e.type === 'boost')) push(now, 'boost', spell || summon ? 140 : 0)
  if (broken) push(now, 'shatter', spell ? 170 : 0)
  if (damage) push(now, 'damage', 160)
  if (heal) push(now, 'heal', 150)
  if (result) push(now, result, 250)
  return { now, contact, attack: false }
}
