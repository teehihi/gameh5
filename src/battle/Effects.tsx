import { useLayoutEffect, useRef } from 'react'
import type { Entry } from '../engine/model'
import { other } from '../engine/model'
import { catalog } from '../engine/catalog'
import { Tile } from '../ui/Card'
import { Mark } from '../ui/kit'
import { playerZone, unitZone, supportZone } from './selection'

function point(zone: string) {
  const bounds = document
    .querySelector<HTMLElement>('[data-zone="' + zone + '"]')
    ?.getBoundingClientRect()
  if (!bounds) return null
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
}

// Anchor each one-shot effect to the actual DOM positions. A fast AI turn
// never waits for an animation and selecting a card cannot replay a cue.
export default function Effects({ events }: { events: Entry[] }) {
  const layer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = layer.current!
    const place = (id: string, zone: string) => {
      const mark = el.querySelector<HTMLElement>('[data-fx="' + id + '"]')
      const p = point(zone)
      if (!p || !mark) return
      // A revealed portrait card is taller than its support slot. Keep the
      // full card in the safe viewport, while preserving the original anchor
      // whenever there is enough room on the playing surface.
      const portrait = mark.classList.contains('fx-trap') || mark.classList.contains('fx-shatter')
      const clamp = (value: number, half: number, edge: number) =>
        Math.min(edge - half - 10, Math.max(half + 10, value))
      mark.style.left = (portrait ? clamp(p.x, mark.offsetWidth / 2, innerWidth) : p.x) + 'px'
      mark.style.top = (portrait ? clamp(p.y, mark.offsetHeight / 2, innerHeight) : p.y) + 'px'
    }
    events.forEach((e, i) => {
      if (e.type === 'attack' && e.lane !== undefined) {
        const a = point(unitZone(e.seat, e.lane))
        const b = point(e.target == null ? playerZone(other(e.seat)) : unitZone(other(e.seat), e.target))
        const line = el.querySelector<HTMLElement>('[data-fx="' + i + '"]')
        if (!a || !b || !line) return
        line.style.left = a.x + 'px'
        line.style.top = a.y + 'px'
        line.style.width = Math.hypot(b.x - a.x, b.y - a.y) + 'px'
        line.style.rotate = Math.atan2(b.y - a.y, b.x - a.x) + 'rad'
      }
      if (e.type === 'break' || e.type === 'trap' || e.type === 'boost' || e.type === 'summon') {
        if (e.lane !== undefined) place(String(i), unitZone(e.seat, e.lane))
        else if (e.slot !== undefined) place(String(i), supportZone(e.seat, e.slot))
      }
    })
  }, [events])
  const spell = events.find((e) => e.type === 'spell' && e.slot === undefined)
  return (
    <div className="fx" aria-hidden="true" ref={layer}>
      {events.map((e, i) => {
        if (e.type === 'attack')
          return (
            <span key={i} className="strike-line" data-fx={i}>
              <i />
              <b />
              <em />
            </span>
          )
        if (e.type === 'trap' && e.card)
          return (
            <span key={i} className="fx-trap" data-fx={i}>
              <span className="fx-flip-card">
                <span className="fx-flip-back card-back" />
                <span className="fx-flip-front">
                  <Tile card={catalog[e.card]} />
                </span>
              </span>
              <span className="fx-rank-label">Lật bẫy</span>
            </span>
          )
        if (e.type === 'break' && e.card)
          return (
            <span key={i} className="fx-shatter" data-fx={i}>
              {[0, 1, 2].map((piece) => (
                <span className={'card-fragment fragment-' + piece} key={piece}>
                  <Tile card={catalog[e.card!]} />
                </span>
              ))}
            </span>
          )
        if (e.type === 'summon')
          return (
            <span key={i} className={'fx-seal ' + (e.card ? catalog[e.card].faction : '')} data-fx={i}>
              <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
                <circle cx="50" cy="50" r="42" strokeWidth="1.2" strokeDasharray="2 6" />
                <path d="M50 5 95 50 50 95 5 50Z M50 13 87 50 50 87 13 50Z" strokeWidth="1.2" />
                <path
                  d="m50 0 4 8-4 8-4-8ZM100 50l-8 4-8-4 8-4ZM50 100l-4-8 4-8 4 8ZM0 50l8-4 8 4-8 4Z"
                  fill="currentColor"
                />
              </svg>
              {e.card && (
                <span className="seal-crest">
                  <Mark name={catalog[e.card].faction} />
                </span>
              )}
            </span>
          )
        if (e.type === 'boost')
          return (
            <span key={i} className="fx-boost" data-fx={i}>
              <svg viewBox="0 0 32 48" fill="currentColor">
                <path d="M16 2 3 15h8v19h10V15h8Zm0 30 11 10-11 6L5 42Z" />
              </svg>
            </span>
          )
        return null
      })}
      {spell?.card && (
        <span className="fx-spell">
          <Tile card={catalog[spell.card]} />
          <span className="fx-rank-label">Dùng phép</span>
        </span>
      )}
    </div>
  )
}
