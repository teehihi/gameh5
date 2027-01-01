import { useState } from 'react'
import {
  Flag,
  History,
  Play as PlayIcon,
  RotateCcw,
  ScrollText,
  SkipForward,
  Trophy,
  Wind,
  Home,
  CircleHelp,
  Box,
} from 'lucide-react'
import { schools, catalog } from '../engine/catalog'
import type { Match, Seat } from '../engine/model'
import { explainStats } from '../engine/rules'
import { CardDetail, Tile } from '../ui/Card'
import { Guide } from '../ui/Guide'
import { Flourish, Modal, Portrait } from '../ui/kit'
import { MatchHistory } from './Hud'
import { type Overlay } from './selection'
import type { Settings } from '../ui/preferences'

function LiveStats({ s, seat, lane }: { s: Match; seat: Seat; lane: number }) {
  const unit = s.players[seat].field[lane]
  if (!unit) return null
  const c = catalog[unit.id]
  if (c.kind !== 'unit') return null
  const { atk, def, parts } = explainStats(s, seat, lane)
  const signed = (n: number) => (n === 0 ? '—' : n > 0 ? '+' + n : '−' + Math.abs(n))
  return (
    <table className="live-stats" aria-label="Chỉ số trên sân">
      <thead>
        <tr>
          <th>Nguồn</th>
          <th>ATK</th>
          <th>DEF</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">In trên lá</th>
          <td>{c.atk}</td>
          <td>{c.def}</td>
        </tr>
        {parts.map((p, i) => (
          <tr key={i}>
            <th scope="row">
              {p.source ? catalog[p.source].name : p.kind === 'tide' ? 'Cột Triều' : 'Tối thiểu 0'}
              {p.kind === 'turn' && <small> · hết lượt</small>}
              {p.kind === 'field' && <small> · đến khi rời sân</small>}
            </th>
            <td>{signed(p.atk)}</td>
            <td>{signed(p.def)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Trên sân</th>
          <td>{atk}</td>
          <td>{def}</td>
        </tr>
      </tfoot>
    </table>
  )
}

type Actions = {
  match: Match
  modal: Overlay
  show: (m: Overlay | null) => void
  pickCard: (uid: number) => void
  settings: Settings
  update: (patch: Partial<Settings>) => void
  resign: () => void
  end: () => void
}
export function More({ match: s, modal, show, pickCard, settings, update, resign, end }: Actions) {
  const [detail, setDetail] = useState<string | null>(null)
  const close = () => show(null)
  if (modal.kind === 'help' || modal.kind === 'tide')
    return <Guide close={close} current={s.turn} start={modal.kind === 'tide' ? 2 : 0} />
  if (modal.kind === 'history')
    return (
      <Modal title="Lịch sử đấu" className="history-view" close={close}>
        <MatchHistory
          match={s}
          overlay={(m) => {
            if (m.kind === 'card') setDetail(m.id)
          }}
        />
        {detail && <CardDetail ids={[detail]} close={() => setDetail(null)} />}
      </Modal>
    )
  if (modal.kind === 'card')
    return (
      <CardDetail
        ids={[modal.id]}
        close={close}
        liveStats={modal.field && <LiveStats s={s} {...modal.field} />}
      />
    )
  if (modal.kind === 'hand' || modal.kind === 'grave') {
    const hand = modal.kind === 'hand'
    const cards = modal.kind === 'grave' ? [...s.players[modal.seat].grave].reverse() : s.players[0].hand
    const name =
      modal.kind === 'hand'
        ? 'Bài trên tay'
        : modal.kind === 'grave' && modal.seat
          ? 'Bài máy đã dùng'
          : 'Bài bạn đã dùng'
    return (
      <Modal title={name + ' · ' + cards.length} className="pile-view" close={close}>
        {cards.length === 0 ? (
          <p>Chưa có lá nào ở đây.</p>
        ) : (
          <div className="pile-list">
            {cards.map((v) => (
              <button
                key={v.uid}
                className="tile-button"
                aria-label={catalog[v.id].name}
                onClick={() => (hand ? pickCard(v.uid) : setDetail(v.id))}
              >
                <Tile card={catalog[v.id]} />
              </button>
            ))}
          </div>
        )}
        {detail && (
          <CardDetail
            ids={cards.map((v) => v.id)}
            start={cards.findIndex((v) => v.id === detail)}
            close={() => setDetail(null)}
          />
        )}
      </Modal>
    )
  }
  if (modal.kind === 'end')
    return (
      <Modal title="Kết thúc lượt?" close={close} className="confirm">
        <p>
          {s.phase === 'prepare' && !s.players[0].field.some(Boolean)
            ? 'Bạn còn có thể triệu hồi quái. Kết lượt lúc này sẽ để trống sân.'
            : 'Bạn vẫn còn quái có thể tấn công. Nếu kết lượt, những đòn này sẽ không được giữ lại.'}
        </p>
        <footer>
          <button className="outline" onClick={close}>
            Ở lại
          </button>
          <button className="gold small" onClick={end}>
            Kết lượt ngay
            <SkipForward />
          </button>
        </footer>
      </Modal>
    )
  if (modal.kind === 'surrender')
    return (
      <Modal title="Đầu hàng?" className="confirm" close={() => show({ kind: 'pause' })}>
        <p>Máy sẽ thắng ván này. Bộ bài đã lưu của bạn vẫn được giữ.</p>
        <footer>
          <button className="outline" onClick={close}>
            Tiếp tục
          </button>
          <button className="gold small" onClick={resign}>
            <Flag />
            Đầu hàng
          </button>
        </footer>
      </Modal>
    )
  return (
    <Modal title="Tạm dừng" close={close} className="pause-panel">
      <p>Đồng hồ và đối thủ máy đang dừng.</p>
      <button className="gold" onClick={close}>
        <PlayIcon />
        Tiếp tục
      </button>
      <button className="outline" onClick={() => show({ kind: 'help' })}>
        <CircleHelp />
        Hướng dẫn
      </button>
      <button className="outline" onClick={() => show({ kind: 'history' })}>
        <History />
        Lịch sử đấu
      </button>
      <button className="outline" onClick={() => update({ fast: !settings.fast })}>
        <SkipForward />
        Tốc độ máy · {settings.fast ? '×2' : '×1'}
      </button>
      <button
        className="outline"
        aria-pressed={settings.models3d}
        onClick={() => update({ models3d: !settings.models3d })}
      >
        <Box />
        Mô hình triệu hồi · {settings.models3d ? '3D' : '2D'}
      </button>
      <button className="resign" onClick={() => show({ kind: 'surrender' })}>
        <Flag />
        Đầu hàng
      </button>
    </Modal>
  )
}

export function Resolution({
  match: s,
  leave,
  again,
  history,
}: {
  match: Match
  leave: () => void
  again: () => void
  history: () => void
}) {
  const result = s.result!
  const won = result.winner === 0
  const faction = s.players[result.winner].faction
  const reasons = {
    lp: 'LP về 0',
    deck: 'Không đủ bài để rút',
    timeout: 'Hai lượt hết giờ liên tiếp',
    resign: 'Đầu hàng',
    disconnect: 'Mất kết nối',
  }
  return (
    <div
      className={'resolution ' + (won ? 'won ' : 'lost ') + faction}
      role="dialog"
      aria-label="Kết quả trận đấu"
      aria-modal="true"
    >
      <div className="score-panel">
        <span className="avatar">
          <Portrait faction={faction} />
        </span>
        <h2>
          <Flourish />
          {won ? 'Chiến thắng' : 'Thất bại'}
          <Flourish className="rev" />
        </h2>
        <p>
          {won ? <Trophy /> : <Wind />} {schools[faction].name} thắng ở lượt {s.turn}
        </p>
        <div className="score">
          <div>
            Bạn <b>{s.players[0].lp} LP</b>
          </div>
          <span>{reasons[result.reason]}</span>
          <div>
            Máy <b>{s.players[1].lp} LP</b>
          </div>
        </div>
        <div className="replay">
          <button className="outline" onClick={leave}>
            <Home />
            Về sảnh
          </button>
          <button className="gold" onClick={again} autoFocus>
            <RotateCcw />
            Đấu lại
          </button>
        </div>
        <button className="review" onClick={history}>
          <ScrollText />
          Xem lại lịch sử
        </button>
      </div>
    </div>
  )
}
