import type { Alter, Faction } from './catalog'

export const LIFE = 4000
export const TURN_MS = 90_000
export const TIDE_BONUS = 200
export const LANES = 3
export const SLOTS = 2
export const OPENING = 5
export type Seat = 0 | 1
export type Stance = 'attack' | 'defense'
export type Instance = { id: string; uid: number }
export type Unit = Instance & {
  stance: Stance
  entered: number
  rotated: number
  attacked: number
  modifiers: (Alter & { source: string })[]
}
export type Support = Instance & { placed: number }
export interface Player {
  faction: Faction
  lp: number
  deck: Instance[]
  hand: Instance[]
  grave: Instance[]
  field: (Unit | null)[]
  back: (Support | null)[]
  timeouts: number
}
export type Reason = 'lp' | 'deck' | 'timeout' | 'resign' | 'disconnect'
export type EventType =
  | 'start'
  | 'draw'
  | 'prepare'
  | 'summon'
  | 'set'
  | 'spell'
  | 'trap'
  | 'shift'
  | 'battle'
  | 'attack'
  | 'cancel'
  | 'break'
  | 'boost'
  | 'damage'
  | 'heal'
  | 'end'
  | 'timeout'
  | 'finish'
  | 'bounce'
export interface Entry {
  type: EventType
  seat: Seat
  turn: number
  text: string
  card?: string
  lane?: number
  slot?: number
  target?: number | null
  amount?: number
}
export interface Match {
  players: [Player, Player]
  active: Seat
  turn: number
  // Draw and end resolve immediately. Only actionable phases accept commands.
  phase: 'prepare' | 'battle' | 'finished'
  normalUsed: boolean
  spells: number
  expires: number
  revision: number
  lastTime: number
  log: Entry[]
  result: { winner: Seat; reason: Reason } | null
}

export type HandMove =
  | { type: 'summon'; uid: number; lane: number; stance: Stance; mode: 'normal' | 'special' }
  | { type: 'place'; uid: number; slot: number }
  | { type: 'cast'; uid: number; target: number | null }
export type Play =
  | HandMove
  | { type: 'shift'; lane: number }
  | { type: 'dismiss'; slot: number }
  | { type: 'battle' }
  | { type: 'attack'; lane: number; target: number | null }
  | { type: 'end' }
export type Action = Play | { type: 'resign' }
export type Setup = { faction: Faction; list?: string[] }
export type Rules = { seats: [Setup, Setup]; first?: Seat; seed: number; now: number }

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0)
export const tide = (turn: number) => turn % LANES
export const laneName = (lane: number) => ['trái', 'giữa', 'phải'][lane]
export const title = (stance: Stance) => (stance === 'attack' ? 'Tấn công' : 'Phòng thủ')
export const filled = <T>(slots: (T | null)[]) => slots.filter((x): x is T => x !== null)
export const indices = <T>(slots: (T | null)[], free = false) =>
  slots.flatMap((x, i) => ((x === null) === free ? [i] : []))
