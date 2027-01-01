import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Plus, Shield, Swords } from 'lucide-react'
import { catalog } from '../engine/catalog'
import { laneName, tide, title, type Entry, type Match, type Play, type Seat } from '../engine/model'
import { canStrike, stats, handMoves } from '../engine/rules'
import { Mark, Art } from '../ui/kit'
import { Tile, Values } from '../ui/Card'
import { forecast, selectHand, supportZone, unitZone, type Overlay, type Selection } from './selection'
import { hasSummonModel } from './summonModels'
import type { DragControls } from './Drag'

export interface BoardProps {
  match: Match
  seat: Seat
  selected: Selection | null
  pick: (item: Selection | null) => void
  options: Play[]
  targets: Map<string, Play>
  act: (move: Play) => void
  overlay: (m: Overlay) => void
  controls: DragControls
  recent: Entry[]
}
export function Ranks({
  match: s,
  seat,
  selected,
  pick,
  targets,
  act,
  controls,
  options,
  recent,
}: BoardProps) {
  const p = s.players[seat]
  return (
    <div className={'ranks s' + seat} role="group" aria-label={seat ? 'Quái đối thủ' : 'Quái của bạn'}>
      {p.field.map((u, lane) => {
        const zone = unitZone(seat, lane)
        const target = targets.get(zone)
        const chosen = selected?.kind === 'unit' && selected.owner === seat && selected.lane === lane
        const item: Selection = { kind: 'unit', owner: seat, lane }
        const ready = seat === 0 && options.some((m) => m.type === 'attack' && m.lane === lane)
        const pending = seat === 0 && s.active === 0 && s.phase === 'prepare' && canStrike(s, lane)
        const base = (seat ? 'Quái máy ' : 'Quái bạn ') + laneName(lane)
        const classes = [
          'unit-slot',
          lane === tide(s.turn) ? 'lit' : '',
          target ? 'target' : '',
          chosen ? 'focused' : '',
          ready ? 'can-strike' : '',
          u ? 'occupied' : 'vacant',
          target && seat === 1 ? 'hostile' : '',
          controls.drag?.zone === zone && target ? 'aiming' : '',
        ].join(' ')
        if (!u)
          return (
            <button
              key={'empty-' + lane}
              className={classes}
              data-zone={zone}
              disabled={!target}
              aria-label={base + ' trống'}
              onClick={() => target && act(target)}
            >
              <span className="slot-face">
                {target ? <Plus /> : <Mark name="unit" />}
                <small>{target ? 'Triệu hồi' : 'Quái'}</small>
                <i className="lane-index" aria-hidden="true">
                  {String(lane + 1).padStart(2, '0')}
                </i>
              </span>
            </button>
          )
        const c = catalog[u.id]
        const { atk, def } = stats(s, seat, lane)
        const fresh = recent.some((e) => e.seat === seat && e.lane === lane && e.type === 'summon')
        const hit = recent.some((e) => e.type === 'attack' && e.seat !== seat && e.target === lane)
        const striking = recent.some((e) => e.type === 'attack' && e.seat === seat && e.lane === lane)
        const exhausted = s.active === seat && u.attacked === s.turn
        const dir = u.stance === 'attack'
        const message = base + ' • ' + c.name + ' • ' + title(u.stance) + ' • ATK ' + atk + ' DEF ' + def
        return (
          <button
            key={'unit-' + u.uid}
            className={[
              classes,
              u.stance,
              fresh ? 'summoned' : '',
              hit ? 'impact' : '',
              striking ? 'lunge' : '',
              exhausted ? 'spent' : '',
            ].join(' ')}
            data-zone={zone}
            data-summon-model={hasSummonModel(c.id) ? c.id : undefined}
            data-summon-uid={u.uid}
            aria-label={
              message +
              (pending || ready ? ' • Sẵn sàng tấn công' : '') +
              (target?.type === 'attack' ? ' • ' + forecast(s, target) : '')
            }
            aria-pressed={chosen}
            {...controls.handle(item, c, ready, () =>
              target ? act(target) : pick(chosen ? null : item),
            )}
          >
            <span className={'unit-face ' + c.faction + ' rank-' + c.rarity}>
              <Art card={c} />
              {hasSummonModel(c.id) && (
                <span className="summon-stage" aria-hidden="true">
                  <i className="sculpt-platform" />
                  <i className="sculpt-ring" />
                </span>
              )}
              <span className="unit-shade" />
              <span className="stance-icon">{dir ? <Swords /> : <Shield />}</span>
              {exhausted && <span className="spent-label">Đã đánh</span>}
              <span className="unit-seal" aria-hidden="true">
                <Mark name={c.faction} />
                {c.rarity !== 'common' && <Mark name="rare" />}
              </span>
              <span className="unit-name">{c.name}</span>
              <Values atk={atk} def={def} active={u.stance} />
            </span>
            {target?.type === 'attack' && <span className="forecast">{forecast(s, target)}</span>}
            {chosen && ready && targets.size > 0 && <span className="attacker-label">Ra đòn</span>}
            {(ready || (pending && !selected)) && !chosen && (
              <span className={pending ? 'ready-dot pending' : 'ready-dot'}>
                <Mark name="atk" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Backline({
  match: s,
  seat,
  selected,
  pick,
  targets,
  act,
  controls,
  overlay,
  recent,
}: BoardProps) {
  const p = s.players[seat]
  const top = p.grave.at(-1)
  return (
    <div
      className={'backline s' + seat}
      role="group"
      aria-label={seat ? 'Hàng sau của máy' : 'Hàng sau của bạn'}
    >
      <button
        className="pile grave"
        data-zone={'grave-' + seat}
        aria-label={'Bài đã dùng ' + (seat ? 'của máy' : 'của bạn') + ' • ' + p.grave.length}
        title="Bài đã dùng"
        onClick={() => overlay({ kind: 'grave', seat })}
      >
        <span className="stack">{top ? <Art card={catalog[top.id]} /> : <Mark name="buried" />}</span>
        <span className="pile-tag" aria-hidden="true">
          Đã dùng
        </span>
        <b>{p.grave.length}</b>
      </button>
      {p.back.map((b, slot) => {
        const zone = supportZone(seat, slot)
        const target = targets.get(zone)
        const chosen = selected?.kind === 'support' && selected.owner === seat && selected.slot === slot
        const item: Selection = { kind: 'support', owner: seat, slot }
        const fresh = recent.some(
          (e) => e.seat === seat && e.slot === slot && (e.type === 'spell' || e.type === 'set'),
        )
        const c = b ? catalog[b.id] : null
        const hidden = c?.kind === 'trap'
        const label = hidden && seat === 1 ? 'Bẫy úp' : (c?.name ?? 'trống')
        return (
          <button
            key={b ? b.uid : 'slot-' + slot}
            data-zone={zone}
            disabled={!target && !c}
            aria-label={'Hàng sau ' + (seat ? 'máy ' : 'bạn ') + (slot + 1) + ' • ' + label}
            aria-pressed={chosen}
            className={[
              'support-slot',
              target ? 'target' : '',
              chosen ? 'focused' : '',
              target && seat === 1 ? 'hostile' : '',
              c ? c.kind : 'vacant',
              hidden ? 'facedown' : '',
              fresh ? 'summoned' : '',
              controls.drag?.zone === zone && target ? 'aiming' : '',
            ].join(' ')}
            onClick={() => (target ? act(target) : pick(chosen ? null : item))}
          >
            {!c ? (
              <span className="slot-face">
                {target ? (
                  <Plus />
                ) : (
                  <span className="dual">
                    <Mark name="spell" />
                    <Mark name="trap" />
                  </span>
                )}
                <small>{target ? 'Đặt vào ô' : 'Phép · Bẫy'}</small>
              </span>
            ) : (
              <span className="support-card">
                {hidden ? <span className="card-back" /> : <Art card={c} />}
                {(!hidden || !seat) && <span className="support-name">{c.name}</span>}
                {hidden && <Mark name="trap" />}
              </span>
            )}
          </button>
        )
      })}
      <span
        className="pile deck"
        data-zone={'deck-' + seat}
        role="img"
        aria-label={'Kho bài ' + (seat ? 'máy' : 'bạn') + ' • ' + p.deck.length}
        title="Số lá trong kho"
      >
        <span className="stack">{p.deck.length > 0 && <span className="card-back" />}</span>
        <span className="pile-tag" aria-hidden="true">
          Kho bài
        </span>
        <b>{p.deck.length}</b>
      </span>
    </div>
  )
}

export function OpponentHand({ count }: { count: number }) {
  const n = Math.min(3, count)
  return (
    <div className="opponent-hand" role="img" aria-label={'Máy cầm ' + count + ' lá'}>
      <span className="enemy-stock" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="card-back" style={{ rotate: (i - (n - 1) / 2) * 6 + 'deg' }} />
        ))}
        {!count && <span className="empty-stock" />}
      </span>
      <span className="enemy-hand-count">
        <b>{count}</b> lá trên tay
      </span>
    </div>
  )
}

export function Hand({ match: s, selected, pick, controls, recent }: BoardProps) {
  const hand = s.players[0].hand
  const scroll = useRef<HTMLDivElement>(null)
  const previousSize = useRef(hand.length)
  useEffect(() => {
    if (scroll.current && hand.length > previousSize.current)
      scroll.current.scrollLeft = scroll.current.scrollWidth
    previousSize.current = hand.length
  }, [hand.length])
  const slide = (direction: number) =>
    scroll.current?.scrollBy({ left: direction * scroll.current.clientWidth * 0.68, behavior: 'smooth' })
  return (
    <div
      className={'hand ' + (hand.length > 5 ? 'crowded' : '')}
      data-zone="hand-0"
      aria-label="Bài trên tay"
    >
      {hand.length > 5 && (
        <button aria-label="Cuộn bài sang trái" className="scroll-hand prev" onClick={() => slide(-1)}>
          <ChevronLeft />
        </button>
      )}
      <div className="hand-scroll" ref={scroll}>
        {hand.map((instance, i) => {
          const { uid, id } = instance
          const card = catalog[id]
          const available = s.active === 0 ? handMoves(s, uid) : []
          const isPicked = selected?.kind === 'hand' && selected.uid === uid
          const item = isPicked ? selected : selectHand(available, uid)
          const drawn = i === hand.length - 1 && recent.some((e) => e.type === 'draw' && e.seat === 0)
          const delta = hand.length > 5 ? 0 : i - (hand.length - 1) / 2
          return (
            <button
              key={uid}
              data-hand={uid}
              aria-label={card.name}
              aria-pressed={isPicked}
              className={[
                'hand-card',
                available.length ? 'playable' : 'inactive',
                isPicked ? 'picked' : '',
                drawn ? 'drawn' : '',
              ].join(' ')}
              style={{ rotate: delta * 2.8 + 'deg', translate: '0 ' + Math.abs(delta) * 3 + '%' }}
              {...controls.handle(item, card, !!available.length, () => pick(isPicked ? null : item))}
            >
              <Tile card={card} hand />
            </button>
          )
        })}
        {!hand.length && <span className="no-cards">Hết bài trên tay</span>}
      </div>
      {hand.length > 5 && (
        <button aria-label="Cuộn bài sang phải" className="scroll-hand next" onClick={() => slide(1)}>
          <ChevronRight />
        </button>
      )}
    </div>
  )
}
