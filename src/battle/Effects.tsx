import { useLayoutEffect, useRef } from 'react'
import type { Entry } from '../engine/model'
import { other } from '../engine/model'
import { catalog } from '../engine/catalog'
import { Tile } from '../ui/Card'
import { Mark } from '../ui/kit'
import { playerZone, unitZone, supportZone } from './selection'
import { hasSummonModel } from './summonModels'

function point(zone: string) {
  const bounds = document
    .querySelector<HTMLElement>('[data-zone="' + zone + '"]')
    ?.getBoundingClientRect()
  if (!bounds) return null
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
}

// Each school uses a restrained ink/material vocabulary, not identical glow.
function InkMotif({ school }: { school: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
      {school === 'moon' ? (
        <>
          <path d="M12 82Q38 3 73 42T109 34M8 97Q51 44 74 74T113 63" />
          <path d="M25 32Q48 20 62 30M72 95Q89 104 101 91" />
        </>
      ) : school === 'wild' ? (
        <>
          <path d="M10 87Q62 97 98 23M32 85Q25 58 48 51Q56 75 32 85M59 69Q48 34 77 34Q85 57 59 69M79 45Q85 20 108 19Q108 38 79 45" />
        </>
      ) : school === 'sun' ? (
        <>
          <path d="M15 92 36 55 54 65 86 12 77 49 100 40 91 88M13 73 7 88M96 16 110 3M100 75 115 63" />
        </>
      ) : (
        <>
          <path d="M18 83V38h19v-15h46v15h19v45H83v13H37V83ZM38 40 82 80M38 80 82 40" />
          <circle cx="60" cy="60" r="28" strokeDasharray="9 6" />
        </>
      )}
    </svg>
  )
}
function InkFlecks() {
  return (
    <span className="ink-flecks" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={'fleck f' + i} />
      ))}
    </span>
  )
}

// Anchor each one-shot effect to the actual DOM positions. A fast AI turn
// never waits for an animation and selecting a card cannot replay a cue.
export default function Effects({ events, models3d }: { events: Entry[]; models3d: boolean }) {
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
      const rect = document
        .querySelector<HTMLElement>('[data-zone="' + zone + '"]')
        ?.getBoundingClientRect()
      const y = mark.classList.contains('model-shatter') && rect ? p.y + rect.height * 0.23 : p.y
      mark.style.top = (portrait ? clamp(y, mark.offsetHeight / 2, innerHeight) : y) + 'px'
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
        const projectile = el.querySelector<HTMLElement>('[data-projectile="' + i + '"]')
        if (projectile) {
          projectile.style.left = a.x + 'px'
          projectile.style.top = a.y + 'px'
          projectile.style.setProperty('--travel', Math.hypot(b.x - a.x, b.y - a.y) + 'px')
          projectile.style.setProperty('--angle', Math.atan2(b.y - a.y, b.x - a.x) + 'rad')
          projectile.style.rotate = Math.atan2(b.y - a.y, b.x - a.x) + 'rad'
        }
        const hit = el.querySelector<HTMLElement>('[data-fx="hit-' + i + '"]')
        if (hit) {
          hit.style.left = b.x + 'px'
          hit.style.top = b.y + 'px'
          hit.style.setProperty('--angle', Math.atan2(b.y - a.y, b.x - a.x) + 'rad')
        }
      }
      if (
        e.type === 'break' ||
        e.type === 'trap' ||
        e.type === 'boost' ||
        e.type === 'summon' ||
        e.type === 'shift'
      ) {
        if (e.lane !== undefined) {
          place(String(i), unitZone(e.seat, e.lane))
          place('motif-' + i, unitZone(e.seat, e.lane))
        } else if (e.slot !== undefined) {
          place(String(i), supportZone(e.seat, e.slot))
          place('motif-' + i, supportZone(e.seat, e.slot))
        }
      }
    })
  }, [events])
  const spell = events.find((e) => e.type === 'spell' && e.slot === undefined)
  const attack = events.find((e) => e.type === 'attack')
  const modelStrike = !!(models3d && attack?.card && hasSummonModel(attack.card))
  const cancelled = events.some((e) => e.type === 'cancel')
  const sourceSchool = spell?.card
    ? catalog[spell.card].faction
    : events.find((e) => e.type === 'trap' && e.card)?.card
      ? catalog[events.find((e) => e.type === 'trap' && e.card)!.card!].faction
      : 'wild'
  return (
    <div className={'fx' + (modelStrike ? ' fx-model-clash' : '')} aria-hidden="true" ref={layer}>
      {events.map((e, i) => {
        if (e.type === 'attack') {
          const school = e.card ? catalog[e.card].faction : ''
          const ranged = school === 'moon' || school === 'gear'
          return (
            <span
              className={'attack-cue ' + school + (modelStrike ? ' physical' : ranged ? ' ranged' : '')}
              key={i}
            >
              <span className="strike-line" data-fx={i}>
                <i />
                <b />
                <em />
              </span>
              {ranged && !modelStrike && <span className="spell-trail" data-projectile={i} />}
              <span className={'clash-impact' + (cancelled ? ' guarded' : '')} data-fx={'hit-' + i}>
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  {cancelled ? (
                    <>
                      <circle cx="60" cy="60" r="44" className="ward-outer" />
                      <path className="ward-inner" d="m60 24 31 14v26q-1 20-31 34Q30 84 29 64V38Z" />
                      <path d="m48 60 8 9 17-21" fill="none" strokeWidth="5" />
                    </>
                  ) : (
                    <>
                      <path
                        className="claw-shadow"
                        d="M15 95Q37 34 103 16Q58 50 44 106ZM3 65Q31 27 81 12Q52 40 29 81ZM47 110Q69 73 116 42Q90 78 81 112Z"
                      />
                      <path
                        className="claw-core"
                        d="M21 91Q45 39 98 21Q54 53 42 100ZM9 63Q34 32 76 18Q49 42 28 76ZM53 105Q74 76 110 48Q88 80 79 107Z"
                      />
                      <path
                        className="claw-glint"
                        d="m17 21 5 10 9 2-8 5-1 10-5-10-10-2 8-5ZM93 83l4 10 10 4-10 3-4 10-4-10-10-3 10-4Z"
                      />
                    </>
                  )}
                </svg>
                <span className="impact-beat" />
                <InkFlecks />
              </span>
            </span>
          )
        }
        if (e.type === 'trap' && e.card)
          return (
            <span key={i} className={'fx-trap ' + catalog[e.card].faction} data-fx={i}>
              <span className="trap-latch">
                <svg viewBox="0 0 40 40" fill="none" stroke="currentColor">
                  <path d="M11 20v-7a9 9 0 0 1 18 0v7M8 20h24v15H8Z" strokeWidth="2.5" />
                  <path d="m16 28 4 4 6-8" strokeWidth="2" />
                </svg>
              </span>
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
            <span
              key={i}
              className={'fx-shatter ' + (models3d && hasSummonModel(e.card) ? 'model-shatter' : '')}
              data-fx={i}
            >
              {[0, 1, 2].map((piece) => (
                <span className={'card-fragment fragment-' + piece} key={piece}>
                  <Tile card={catalog[e.card!]} />
                </span>
              ))}
            </span>
          )
        if (e.type === 'summon')
          return (
            <span key={i} className="summon-cues">
              <span
                className={'fx-summon-ink ' + (e.card ? catalog[e.card].faction : 'wild')}
                data-fx={'motif-' + i}
              >
                <InkMotif school={e.card ? catalog[e.card].faction : 'wild'} />
                <InkFlecks />
              </span>
              <span className={'fx-seal ' + (e.card ? catalog[e.card].faction : '')} data-fx={i}>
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
            </span>
          )
        if (e.type === 'boost' || e.type === 'shift')
          return (
            <span key={i} className="summon-cues">
              <span className={'fx-enchant ' + sourceSchool} data-fx={'motif-' + i}>
                <InkMotif school={sourceSchool} />
              </span>
              <span className="fx-boost" data-fx={i}>
                <svg viewBox="0 0 32 48" fill="currentColor">
                  <path d="M16 2 3 15h8v19h10V15h8Zm0 30 11 10-11 6L5 42Z" />
                </svg>
              </span>
            </span>
          )
        return null
      })}
      {spell?.card && (
        <span className={'fx-spell ' + catalog[spell.card].faction}>
          <span className="spell-ink">
            <InkMotif school={catalog[spell.card].faction} />
            <InkFlecks />
          </span>
          <Tile card={catalog[spell.card]} />
          <span className="fx-rank-label">Dùng phép</span>
        </span>
      )}
    </div>
  )
}
