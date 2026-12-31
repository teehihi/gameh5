import { useCallback, useEffect, useRef, useState } from 'react'
import { choose } from '../engine/ai'
import { forfeit, newMatch, submit, tick } from '../engine/match'
import type { Match, Play, Rules } from '../engine/model'
import { sound, type Cue } from '../ui/sound'

function advance(old: Match, now: number, action?: Play | 'resign') {
  if (!action) return tick(old, now)
  if (action === 'resign') return forfeit(old, 0, now, 'resign')
  return submit(old, old.active, old.revision, action, now)
}
const secondsLeft = (match: Match, now: number) => Math.max(0, Math.ceil((match.expires - now) / 1000))

export function useDuel(setup: Rules, paused: boolean, fast: boolean, audio: boolean) {
  const [frame, setFrame] = useState(() => ({ match: newMatch(setup), start: 0 }))
  const { match, start } = frame
  const [seconds, setSeconds] = useState(() => secondsLeft(match, setup.now))
  const pauseOffset = useRef(0)
  const pausedAt = useRef<number | null>(null)
  const seen = useRef(-1)
  const act = useCallback(
    (action?: Play | 'resign') => {
      // A dialog may submit "end" or "resign" before its effect cleans up.
      // Such commands have the same logical time as when it opened.
      const now = (pausedAt.current ?? Date.now()) - pauseOffset.current
      setFrame((old) => {
        if (old.match.revision !== match.revision || old.match.result) return old
        const next = advance(old.match, Math.max(now, old.match.lastTime), action)
        return next === old.match ? old : { match: next, start: old.match.log.length }
      })
    },
    [match.revision],
  )

  useEffect(() => {
    if (seen.current === match.revision) return
    seen.current = match.revision
    if (!audio) return
    const events = match.log.slice(start)
    let cue: Cue = 'place'
    if (events.some((e) => e.type === 'attack')) cue = 'attack'
    if (events.some((e) => e.type === 'trap')) cue = 'trap'
    if (match.result) cue = match.result.winner === 0 ? 'win' : 'end'
    sound(cue)
  }, [match, start, audio])

  useEffect(() => {
    if (match.result) return
    if (paused) {
      const start = Date.now()
      pausedAt.current = start
      return () => {
        pauseOffset.current += Math.max(0, Date.now() - start)
        pausedAt.current = null
      }
    }
    const update = () => {
      const left = secondsLeft(match, Date.now() - pauseOffset.current)
      setSeconds(left)
      if (left <= 0) act()
    }
    update()
    const clock = window.setInterval(update, 200)
    const ai =
      match.active === 1
        ? window.setTimeout(
            () => act(choose(match)),
            (fast ? 420 : 920) + (match.phase === 'battle' ? 80 : 0),
          )
        : undefined
    return () => {
      window.clearInterval(clock)
      window.clearTimeout(ai)
    }
  }, [match, act, paused, fast])
  return { match, act, seconds, recent: match.log.slice(start) }
}
