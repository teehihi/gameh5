import {
  Archive,
  ScrollText,
  Eye,
  History,
  Heart,
  Wind,
  Layers3,
  Pause,
  Shield,
  SkipForward,
  Swords,
  X,
  Zap,
  RotateCw,
  WandSparkles,
  Check,
  ArrowRight,
} from 'lucide-react'
import { catalog, schools } from '../engine/catalog'
import { laneName, tide, title, TURN_MS, type Entry, type Match } from '../engine/model'
import { canStrike, handMoves, nextStance, stats } from '../engine/rules'
import { cardType, effectText } from '../engine/text'
import { Art, Mark, Portrait, Tools } from '../ui/kit'
import { Values } from '../ui/Card'
import type { Settings } from '../ui/preferences'
import { hint, playerZone, selectedCard, type Overlay } from './selection'
import type { BoardProps } from './Field'

export function Life({ match: s, seat, targets, act, recent, overlay, controls }: BoardProps) {
  const p = s.players[seat],
    d = schools[p.faction]
  const target = targets.get(playerZone(seat))
  const loss = recent.find((e) => e.seat === seat && (e.type === 'damage' || e.type === 'heal'))
  const name = seat ? 'Máy' : 'Bạn'
  return (
    <div
      className={[
        'life',
        's' + seat,
        p.faction,
        s.active === seat ? 'turn' : '',
        target ? 'target hostile' : '',
        target && controls.drag?.zone === playerZone(seat) ? 'aiming' : '',
      ].join(' ')}
      data-zone={playerZone(seat)}
    >
      <span className="avatar">
        <Portrait faction={p.faction} />
      </span>
      <div className="life-panel">
        <span className="player-name">
          <Mark name={p.faction} />
          {d.name}
          <small>{name}</small>
        </span>
        <div className="lp">
          <span>LP</span>
          <b aria-label={name + ' ' + p.lp + ' LP'}>{p.lp}</b>
          <i>/ 4000</i>
        </div>
        <span className="life-track">
          <i style={{ width: p.lp / 40 + '%' }} />
        </span>
      </div>
      {target && (
        <button className="strike-direct" aria-label="Tấn công trực tiếp" onClick={() => act(target)}>
          <Swords />
          Đánh trực tiếp
        </button>
      )}
      {loss && (
        <span key={s.revision} className={'damage ' + loss.type}>
          {loss.type === 'damage' ? '−' : '+'}
          {loss.amount}
        </span>
      )}
      {seat === 0 && !target && (
        <button
          className="hand-total"
          aria-label={'Xem ' + p.hand.length + ' lá trên tay'}
          onClick={() => overlay({ kind: 'hand' })}
        >
          <Layers3 />
          {p.hand.length}
        </button>
      )}
      {seat === 1 && !target && (
        <span className="hand-total" aria-label={p.hand.length + ' lá'}>
          <Layers3 />
          {p.hand.length}
        </span>
      )}
    </div>
  )
}

export function Log({ entries, compact = false }: { entries: Entry[]; compact?: boolean }) {
  const trim = compact
    ? entries
        .filter((e) => !['start', 'draw', 'prepare', 'battle', 'end'].includes(e.type))
        .slice(-4)
        .reverse()
    : [...entries].reverse()
  return (
    <ol className={'feed ' + (compact ? 'compact' : '')}>
      {trim.map((event, i) => (
        <li key={i} className={'s' + event.seat + ' ' + event.type}>
          {!compact && <time>L{event.turn}</time>}
          {compact ? (
            <>
              <span className="event-mark">
                {event.card ? (
                  <Art card={catalog[event.card]} />
                ) : event.type === 'set' ? (
                  <Mark name="trap" />
                ) : event.type === 'heal' || event.type === 'damage' ? (
                  <Heart />
                ) : (
                  <Wind />
                )}
              </span>
              <p>
                <b>{event.seat ? 'Máy' : 'Bạn'}</b> {event.text}
              </p>
            </>
          ) : (
            <>
              <span>{event.seat ? 'Máy' : 'Bạn'}</span>
              <p>{event.text}</p>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}

export function Info({ match: s, selected: item, pick, overlay, options }: BoardProps) {
  const card = selectedCard(s, item)
  const details = () => {
    if (card)
      overlay({
        kind: 'card',
        id: card.id,
        field: item?.kind === 'unit' ? { seat: item.owner, lane: item.lane } : undefined,
      })
  }
  const hero = item?.kind === 'unit' ? s.players[item.owner].field[item.lane] : null
  const values =
    item?.kind === 'unit' && hero
      ? stats(s, item.owner, item.lane)
      : card?.kind === 'unit'
        ? card
        : undefined
  const impossible = item?.kind === 'hand' && !options.some((m) => 'uid' in m && m.uid === item.uid)
  const first = s.log.length === 2
  return (
    <aside className={'info ' + (item ? 'inspecting' : '')}>
      {!item && (
        <>
          <button className="log-link" onClick={() => overlay({ kind: 'history' })}>
            <ScrollText />
            Lịch sử đấu
            <ArrowRight />
          </button>
          {first ? (
            <div className="opening-note">
              <p>{s.active === 0 ? 'Bạn' : 'Máy'} đi trước. Lượt đầu không rút thêm hoặc tấn công.</p>
              <button onClick={() => overlay({ kind: 'tide' })}>
                <Mark name="tide" />
                <span>
                  <b>Cột Triều</b> tăng 200 ATK và DEF cho cả hai bên.
                </span>
              </button>
            </div>
          ) : (
            <Log entries={s.log} compact />
          )}
        </>
      )}
      {item && (
        <div className={'readout ' + (card?.faction ?? '')} key={card?.id ?? 'hidden'}>
          <button className="icon plain cancel-pick" aria-label="Bỏ chọn" onClick={() => pick(null)}>
            <X />
          </button>
          {card ? (
            <>
              <div className="readout-top">
                <button className="zoom" aria-label="Phóng to lá bài" onClick={details}>
                  <Art card={card} />
                  <Eye />
                </button>
                <div>
                  <small>
                    <Mark name={card.kind} />
                    {hero ? title(hero.stance) : cardType(card)}
                  </small>
                  <h3>{card.name}</h3>
                </div>
              </div>
              {values && <Values atk={values.atk} def={values.def} active={hero?.stance} />}
              {card.ability.when !== 'none' && <p>{effectText(card)}</p>}
              {item.kind === 'hand' && !impossible && card.kind === 'unit' && (
                <span className="call-kind">
                  <Zap />
                  {item.mode === 'special' ? 'Triệu hồi đặc biệt' : 'Triệu hồi thường'}
                </span>
              )}
              {item.kind === 'support' && card.kind === 'trap' && (
                <span className="call-kind">
                  <Mark name="trap" />
                  Đang đặt úp
                </span>
              )}
              <button className="detail-open" onClick={details}>
                <Eye />
                Xem chi tiết
              </button>
            </>
          ) : (
            <>
              <div className="readout-top">
                <div className="zoom card-back" />
                <h3>Bẫy úp</h3>
              </div>
              <p>Chỉ lộ diện khi kích hoạt hoặc rời sân.</p>
            </>
          )}
        </div>
      )}
    </aside>
  )
}

export function TideTrack({ match: s, open }: { match: Match; open: () => void }) {
  const index = tide(s.turn)
  return (
    <button
      className="tide-line"
      onClick={open}
      aria-label={'Cột Triều ' + laneName(index) + ' cộng 200, tiếp theo ' + laneName(tide(s.turn + 1))}
    >
      {[0, 1, 2].map((lane) => (
        <span
          key={lane}
          className={lane === index ? 'current' : lane === tide(s.turn + 1) ? 'next' : ''}
        >
          {lane === index ? (
            <>
              <Mark name="tide" />
              <b className="tide-caption">Triều</b> +200
            </>
          ) : lane === tide(s.turn + 1) ? (
            <>
              <ArrowRight />
              Kế tiếp
            </>
          ) : (
            <i />
          )}
        </span>
      ))}
    </button>
  )
}

function Timer({ seconds, s }: { seconds: number; s: Match }) {
  const own = s.active === 0
  return (
    <div className={'turn-panel ' + (own ? 'own' : 'theirs') + (seconds <= 15 ? ' low' : '')}>
      <div className="clock">
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle
            cx="30"
            cy="30"
            r="22.8"
            strokeDasharray="0.75 3.229"
            strokeWidth="2.2"
            className="ticks"
          />
          <circle cx="30" cy="30" r="27" />
          <circle
            cx="30"
            cy="30"
            r="27"
            strokeDasharray={170}
            strokeDashoffset={170 * (1 - (seconds * 1000) / TURN_MS)}
          />
        </svg>
        <span role="timer" aria-label={'Còn ' + seconds + ' giây'}>
          {seconds}
        </span>
      </div>
      <div className="phase">
        <div>
          <small>Lượt {s.turn}</small>
          <span>{own ? 'Bạn' : 'Máy'}</span>
        </div>
        <strong>
          {s.phase === 'prepare' ? 'Chuẩn bị' : s.phase === 'battle' ? 'Chiến đấu' : 'Kết thúc'}
        </strong>
      </div>
    </div>
  )
}

type ControlProps = BoardProps & {
  settings: Settings
  update: (p: Partial<Settings>) => void
  seconds: number
  end: () => void
}
export function Commands(props: ControlProps) {
  const {
    match: s,
    selected: item,
    pick,
    options,
    settings,
    update,
    targets,
    act,
    seconds,
    overlay,
    end,
  } = props
  const card = selectedCard(s, item)
  const isMine = s.active === 0
  const prepare = s.phase === 'prepare'
  const summon =
    item?.kind === 'hand' && card?.kind === 'unit'
      ? handMoves(s, item.uid).filter((m) => m.type === 'summon')
      : []
  const special = summon.some((m) => m.mode === 'special')
  const normal = summon.some((m) => m.mode === 'normal')
  const enter = options.find((x) => x.type === 'battle')
  const instant = targets.get('instant')
  const attack = targets.get(playerZone(1))
  const shift =
    item?.kind === 'unit' && item.owner === 0
      ? options.find((m) => m.type === 'shift' && m.lane === item.lane)
      : undefined
  const dismiss =
    item?.kind === 'support' && item.owner === 0
      ? options.find((m) => m.type === 'dismiss' && m.slot === item.slot)
      : undefined
  const instructions = hint(s, item, options, card)
  const warning = item?.kind === 'hand' && !targets.size
  const ending = () => end()
  const context =
    item && isMine && (item.kind !== 'unit' || prepare || item.owner === 1 || targets.size === 0)
  return (
    <section className="console">
      <Tools
        audio={settings.audio}
        toggleAudio={() => update({ audio: !settings.audio })}
        help={() => overlay({ kind: 'help' })}
      >
        <button
          className="icon"
          onClick={() => overlay({ kind: 'history' })}
          aria-label="Nhật ký trận đấu"
          title="Nhật ký trận đấu"
        >
          <History />
        </button>
        <button
          className="icon pause"
          onClick={() => overlay({ kind: 'pause' })}
          aria-label="Tạm dừng"
          title="Tạm dừng"
        >
          <Pause />
        </button>
      </Tools>
      <div className="dash">
        <Timer seconds={seconds} s={s} />
        {!item && prepare && isMine && (
          <div className={'normal-state ' + (s.normalUsed ? 'used' : '')}>
            {s.normalUsed ? <Check /> : <Mark name="unit" />}
            {s.normalUsed ? 'Đã gọi thường' : 'Còn 1 lần gọi thường'}
          </div>
        )}
        {!item && s.phase === 'battle' && isMine && (
          <div className="normal-state">
            <Swords />
            {new Set(options.filter((x) => x.type === 'attack').map((x) => x.lane)).size} quái có thể
            đánh
          </div>
        )}
        <p className={'action-text ' + (warning ? 'warn' : '')} aria-live="polite">
          {instructions}
        </p>
        {item?.kind === 'hand' && summon.length > 0 && (
          <>
            {special && normal && (
              <div className="choice-row" role="group" aria-label="Kiểu triệu hồi">
                <button
                  aria-pressed={item.mode === 'special'}
                  onClick={() => pick({ ...item, mode: 'special' })}
                >
                  Đặc biệt
                </button>
                <button
                  aria-pressed={item.mode === 'normal'}
                  onClick={() => pick({ ...item, mode: 'normal' })}
                >
                  Thường
                </button>
              </div>
            )}
            <div className="choice-row stance-choice" role="group" aria-label="Tư thế">
              <button
                aria-pressed={item.stance === 'attack'}
                onClick={() => pick({ ...item, stance: 'attack' })}
              >
                <Swords />
                Công
              </button>
              <button
                aria-pressed={item.stance === 'defense'}
                onClick={() => pick({ ...item, stance: 'defense' })}
              >
                <Shield />
                Thủ
              </button>
            </div>
          </>
        )}
        {!isMine && (
          <button className="rate" onClick={() => update({ fast: !settings.fast })}>
            <SkipForward />
            {settings.fast ? 'Tốc độ ×2' : 'Tốc độ ×1'}
          </button>
        )}
      </div>
      <div className="commands">
        {!isMine ? (
          <div className="thinking">
            <span />
            <span />
            <span />
            Lượt của máy
          </div>
        ) : (
          <>
            {instant && (
              <button className="gold" data-zone="instant" onClick={() => act(instant)}>
                <WandSparkles />
                Dùng phép
              </button>
            )}
            {shift?.type === 'shift' && (
              <button className="outline" onClick={() => act(shift)}>
                <RotateCw />
                Đổi sang {nextStance(s.players[0].field[shift.lane]!) === 'attack' ? 'công' : 'thủ'}
              </button>
            )}
            {dismiss && (
              <button className="outline" onClick={() => act(dismiss)}>
                <Archive />
                Bỏ phép
              </button>
            )}
            {attack && (
              <button className="gold" onClick={() => act(attack)}>
                <Swords />
                Đánh trực tiếp
              </button>
            )}
            {prepare &&
              (!item || (item.kind === 'unit' && item.owner === 0 && canStrike(s, item.lane))) && (
                <button
                  className={'fight ' + (enter ? 'gold' : 'outline')}
                  disabled={!enter}
                  onClick={() => enter && act(enter)}
                >
                  <Swords />
                  Chiến đấu
                </button>
              )}
            {context ? (
              <button className="outline" onClick={() => pick(null)}>
                <X />
                Hủy chọn
              </button>
            ) : (
              <button
                className={
                  enter || options.some((x) => x.type === 'attack')
                    ? 'outline finish-turn'
                    : 'gold finish-turn'
                }
                onClick={ending}
              >
                Kết lượt
                <SkipForward />
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
export function MatchHistory({ match, overlay }: { match: Match; overlay: (m: Overlay) => void }) {
  const seen = Array.from(new Set(match.log.flatMap((e) => (e.card ? [e.card] : [])))).reverse()
  return (
    <>
      {seen.length > 0 && (
        <div className="played-rail">
          {seen.map((id) => (
            <button key={id} title={catalog[id].name} onClick={() => overlay({ kind: 'card', id })}>
              <Art card={catalog[id]} />
            </button>
          ))}
        </div>
      )}
      <Log entries={match.log} />
    </>
  )
}
