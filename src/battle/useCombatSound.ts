import { useCallback, useLayoutEffect, useRef } from 'react'
import type { Entry } from '../engine/model'
import { sound } from '../ui/sound'
import type { TimedCue } from '../ui/soundSynth'
import { hasSummonModel } from './summonModels'
import { planDuelAudio } from './combatSound'

type Pending = { revision: number; cues: TimedCue[]; timer: number | null }
const play = (list: TimedCue[]) => {
  for (const e of list) sound(e.cue, e.ms)
}
export function useCombatSound(
  events: Entry[],
  revision: number,
  enabled: boolean,
  models3d: boolean,
  result?: 'win' | 'end',
) {
  const seen = useRef(-1)
  const pending = useRef<Pending | null>(null)
  const mute = useRef(!enabled)
  mute.current = !enabled
  const contact = useCallback((id: number) => {
    const target = pending.current
    if (!target || target.revision !== id) return
    if (target.timer !== null) window.clearTimeout(target.timer)
    pending.current = null
    if (!mute.current) play(target.cues)
  }, [])
  useLayoutEffect(() => {
    if (!enabled) {
      if (pending.current?.timer != null) window.clearTimeout(pending.current.timer)
      pending.current = null
      seen.current = revision
      return
    }
    if (seen.current === revision) return
    seen.current = revision
    if (pending.current?.timer != null) window.clearTimeout(pending.current.timer)
    pending.current = null
    const plan = planDuelAudio(events, result)
    play(plan.now)
    if (!plan.attack) return
    const attack = events.find((e) => e.type === 'attack')
    const stage = document.querySelector<HTMLCanvasElement>('.summon-canvas')
    const rendered = !!(
      models3d &&
      attack?.card &&
      hasSummonModel(attack.card) &&
      stage?.dataset.state === 'ready' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    if (rendered) {
      // Real renderer reports its contact frame. If a browser stalls or loses
      // context, a short presentation-only deadline still plays the cue once.
      const timer = window.setTimeout(() => contact(revision), 430)
      pending.current = { revision, cues: plan.contact, timer }
    } else {
      // The original 2D ink strike lands early. No waiting for a nonexistent
      // WebGL contact; the result comes from exactly the same rule events.
      play(plan.contact.map((e) => ({ ...e, ms: e.ms + 110 })))
    }
  }, [events, revision, enabled, models3d, result, contact])
  useLayoutEffect(
    () => () => {
      if (pending.current?.timer != null) window.clearTimeout(pending.current.timer)
      pending.current = null
    },
    [],
  )
  return contact
}
