import { useEffect, useState } from 'react'
import type { Play, Rules } from '../engine/model'
import { handMoves, legal } from '../engine/rules'
import type { Settings } from '../ui/preferences'
import { Tile } from '../ui/Card'
import { Backline, Hand, OpponentHand, Ranks } from './Field'
import { Commands, Info, Life, TideTrack } from './Hud'
import { type Overlay, type Selection, destinations, selectHand } from './selection'
import { useDrag } from './Drag'
import { useDuel } from './useDuel'
import { More, Resolution } from './Dialogs'
import Effects from './Effects'
import { SummonStage } from './SummonStage'
import { hasSummonModel } from './summonModels'
import { useCombatSound } from './useCombatSound'

interface BattleProps {
  setup: Rules
  settings: Settings
  update: (patch: Partial<Settings>) => void
  leave: () => void
  again: () => void
}

export default function Battle({ setup, leave, again, settings, update }: BattleProps) {
  const [modal, show] = useState<Overlay | null>(null)
  const [focus, setFocus] = useState<{ revision: number; item: Selection | null }>({
    revision: 0,
    item: null,
  })
  const { match, act: dispatch, seconds, recent } = useDuel(setup, !!modal, settings.fast)
  const { active, revision, result } = match
  const onContact = useCombatSound(
    recent,
    revision,
    settings.audio,
    settings.models3d,
    result ? (result.winner === 0 ? 'win' : 'end') : undefined,
  )
  const selected = focus.revision === revision ? focus.item : null
  const pick = (item: Selection | null) => setFocus({ revision, item })
  const options = active === 0 ? legal(match) : []
  const targets = destinations(match, selected, options)
  const aimingAttack =
    selected?.kind === 'unit' &&
    selected.owner === 0 &&
    [...targets.values()].some((move) => move.type === 'attack')
  const act = (move: Play) => {
    if (result || active !== 0) return
    if (move.type === 'battle') {
      const next = legal({ ...match, phase: 'battle' }).filter((m) => m.type === 'attack')
      const lanes = new Set(next.map((m) => m.lane))
      const src =
        selected?.kind === 'unit' && selected.owner === 0 && lanes.has(selected.lane)
          ? selected.lane
          : lanes.size === 1
            ? next[0].lane
            : null
      if (src !== null) setFocus({ revision: revision + 1, item: { kind: 'unit', owner: 0, lane: src } })
    }
    dispatch(move)
  }
  const controls = useDrag(pick, (item, zone) => {
    const target = destinations(match, item, options).get(zone)
    if (target) act(target)
  })
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (event.key !== 'Escape' || result || modal || event.defaultPrevented || event.repeat) return
      if (selected) setFocus({ revision, item: null })
      else show({ kind: 'pause' })
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [result, modal, selected, revision])
  const end = () => {
    const canFight = options.some((m) => m.type === 'battle' || m.type === 'attack')
    const unguarded = !match.players[0].field.some(Boolean) && options.some((m) => m.type === 'summon')
    if (canFight || unguarded) show({ kind: 'end' })
    else act({ type: 'end' })
  }
  const common = { match, selected, pick, options, targets, act, overlay: show, controls, recent }
  const me = { ...common, seat: 0 as const }
  const bot = { ...common, seat: 1 as const }
  return (
    <>
      <main
        className={
          'arena ' +
          (active === 0 ? 'my-turn' : 'ai-turn') +
          (controls.drag ? ' dragging' : '') +
          (aimingAttack ? ' choosing-target' : '')
        }
        inert={!!result}
      >
        <Life {...bot} />
        <Info {...me} />
        <Life {...me} />
        <div className="center">
          <div className="duel-table" aria-hidden="true" />
          <div className="arena-site" aria-hidden="true">
            <small>Đấu trường</small>
            <b>Bến Giao Triều</b>
          </div>
          <OpponentHand count={match.players[1].hand.length} />
          <Backline {...bot} />
          <Ranks {...bot} />
          <TideTrack match={match} open={() => show({ kind: 'tide' })} />
          <Ranks {...me} />
          <Backline {...me} />
          <Hand {...me} />
          <SummonStage
            active={
              settings.models3d &&
              match.log.some(
                (event) =>
                  event.type === 'summon' &&
                  event.card &&
                  hasSummonModel(event.card) &&
                  (active === 0 || event.turn < match.turn || event.seat === 0),
              )
            }
            paused={!!modal || !!result}
            aiTurn={active === 1}
            events={recent}
            revision={revision}
            onContact={onContact}
          />
        </div>
        <Commands {...me} seconds={seconds} settings={settings} update={update} end={end} />
        <Effects key={revision} events={recent} models3d={settings.models3d} />
        {controls.drag && (
          <div className="dragging-card" style={{ left: controls.drag.x, top: controls.drag.y }}>
            <Tile card={controls.drag.card} hand />
          </div>
        )}
      </main>
      {result && (
        <Resolution
          match={match}
          leave={leave}
          again={again}
          history={() => show({ kind: 'history' })}
        />
      )}
      {modal && (
        <More
          modal={modal}
          show={show}
          settings={settings}
          update={update}
          match={match}
          resign={() => {
            show(null)
            dispatch('resign')
          }}
          end={() => {
            show(null)
            act({ type: 'end' })
          }}
          pickCard={(uid) => {
            show(null)
            pick(selectHand(handMoves(match, uid), uid))
          }}
        />
      )}
    </>
  )
}
