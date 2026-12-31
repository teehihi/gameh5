import { useLayoutEffect, useRef } from 'react'
import type { Entry } from '../engine/model'
import { other } from '../engine/model'
import { catalog } from '../engine/catalog'
import { Art } from '../ui/kit'
import { Tile } from '../ui/Card'
import { playerZone, unitZone, supportZone } from './selection'

function point(zone: string) {
  const bounds = document
    .querySelector<HTMLElement>('[data-zone="' + zone + '"]')
    ?.getBoundingClientRect()
  if (!bounds) return null
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
}

// Anchor effects to the actual DOM positions. No engine knowledge of pixels, animation or timers.
export default function Effects({ events }: { events: Entry[] }) {
  const layer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = layer.current!
    const place = (id: string, zone: string) => {
      const mark = el.querySelector<HTMLElement>('[data-fx="' + id + '"]')
      const p = point(zone)
      if (!p || !mark) return
      mark.style.left = p.x + 'px'
      mark.style.top = p.y + 'px'
    }
    events.forEach((e, i) => {
      if (e.type === 'attack') {
        const a = point(unitZone(e.seat, e.lane!))
        const b = point(e.target == null ? playerZone(other(e.seat)) : unitZone(other(e.seat), e.target))
        const line = el.querySelector<HTMLElement>('.strike-line')
        if (!a || !b || !line) return
        line.style.left = a.x + 'px'
        line.style.top = a.y + 'px'
        line.style.width = Math.hypot(b.x - a.x, b.y - a.y) + 'px'
        line.style.rotate = Math.atan2(b.y - a.y, b.x - a.x) + 'rad'
      }
      if (e.type === 'break' || e.type === 'trap' || e.type === 'boost' || e.type === 'summon') {
        place(String(i), e.lane !== undefined ? unitZone(e.seat, e.lane) : supportZone(e.seat, e.slot!))
      }
    })
  }, [events])
  const spell = events.find((e) => e.type === 'spell')
  return (
    <div className="fx" aria-hidden="true" ref={layer}>
      {events.map((e, i) => {
        if (e.type === 'attack')
          return (
            <span key={i} className="strike-line">
              <i />
            </span>
          )
        if (e.type === 'trap' && e.card)
          return (
            <span key={i} className="fx-trap" data-fx={i}>
              <Tile card={catalog[e.card]} />
            </span>
          )
        if (e.type === 'break' && e.card)
          return (
            <span key={i} className="fx-shatter" data-fx={i}>
              <Art card={catalog[e.card]} />
            </span>
          )
        if (e.type === 'summon') return <span key={i} className="fx-flash" data-fx={i} />
        if (e.type === 'boost')
          return (
            <span key={i} className="fx-boost" data-fx={i}>
              ✦
            </span>
          )
        return null
      })}
      {spell?.card && (
        <span className="fx-spell">
          <Art card={catalog[spell.card]} />
          <b>{catalog[spell.card].name}</b>
        </span>
      )}
    </div>
  )
}
