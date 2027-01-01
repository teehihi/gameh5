import { useState } from 'react'
import {
  BookOpen,
  ChevronRight,
  Check,
  ChevronDown,
  Layers3,
  PencilRuler,
  Shuffle,
  Swords,
  Wrench,
} from 'lucide-react'
import { catalog, DECK_SIZE, decks, schools, starters, type Faction } from '../engine/catalog'
import { Mark, Tools, Modal, Portrait, Crest } from './kit'
import { CardDetail, Tile } from './Card'
import { chronicles, realms } from '../engine/realms'
import Chronicle from './Chronicle'
import type { Settings } from './preferences'

export type Page = 'lobby' | 'collection' | 'builder'
export type MenuProps = {
  settings: Settings
  update: (data: Partial<Settings>) => void
  go: (screen: Page) => void
}

export function Header({
  page,
  settings,
  update,
  go,
  help,
}: MenuProps & { page: Page; help: () => void }) {
  return (
    <header className="main-header">
      <nav aria-label="Điều hướng">
        <span aria-hidden="true" className="compass" />

        {(
          [
            ['lobby', 'Đấu trường', <Swords />],
            ['collection', 'Bộ sưu tập', <BookOpen />],
            ['builder', 'Xây bộ bài', <Layers3 />],
          ] as const
        ).map(([key, label, icon]) => (
          <button key={key} aria-current={page === key ? 'page' : undefined} onClick={() => go(key)}>
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <Tools audio={settings.audio} toggleAudio={() => update({ audio: !settings.audio })} help={help} />
    </header>
  )
}

function Lineup({
  settings,
  update,
  close,
}: Pick<MenuProps, 'settings' | 'update'> & { close: () => void }) {
  const [opponent, setOpponent] = useState(settings.opponent)
  const [order, setOrder] = useState(settings.order)
  const [fast, setFast] = useState(settings.fast)
  return (
    <Modal title="Thiết lập trận đấu" close={close} className="lineup">
      <h3>Đối thủ máy</h3>
      <div className="rivals">
        {(['random', ...decks.map((d) => d.faction)] as const).map((f) => (
          <button key={f} onClick={() => setOpponent(f)} aria-pressed={opponent === f}>
            <span className="avatar">{f === 'random' ? <Shuffle /> : <Portrait faction={f} />}</span>
            {f === 'random' ? 'Ngẫu nhiên' : schools[f].name}
          </button>
        ))}
      </div>
      <h3>Đi trước</h3>
      <div className="options">
        {(['player', 'bot', 'random'] as const).map((o, i) => (
          <button key={o} aria-pressed={order === o} onClick={() => setOrder(o)}>
            {['Bạn', 'Máy', 'Ngẫu nhiên'][i]}
          </button>
        ))}
      </div>
      <h3>Tốc độ máy</h3>
      <div className="options">
        {[false, true].map((v) => (
          <button key={String(v)} onClick={() => setFast(v)} aria-pressed={fast === v}>
            {v ? 'Nhanh ×2' : 'Bình thường'}
          </button>
        ))}
      </div>
      <footer>
        <button
          className="gold small"
          onClick={() => {
            update({ opponent, order, fast })
            close()
          }}
        >
          <Check />
          Xác nhận
        </button>
      </footer>
    </Modal>
  )
}

function DeckInfo({
  faction,
  list,
  edit,
  close,
}: {
  faction: Faction
  list: string[]
  edit: () => void
  close: () => void
}) {
  const [index, inspect] = useState<number | null>(null)
  const d = schools[faction]
  const ids = Object.keys(d.cards).filter((id) => list.includes(id))
  const combo = d.combo.filter((id) => list.includes(id))
  return (
    <Modal
      title={
        <>
          <Mark name={faction} />
          {d.name} <small>· {list.length} lá</small>
        </>
      }
      label={d.name}
      className={'deck-info ' + faction}
      close={close}
    >
      <div className="deck-info-grid">
        <div className="deck-story">
          <h3>{d.style}</h3>
          <p className="story">
            <b>
              {chronicles[faction].title} · {realms[faction].name}
            </b>
            <br />
            {realms[faction].story}
          </p>
          {combo.length === d.combo.length && (
            <>
              <h4>Phối hợp</h4>
              <p>
                <strong>{d.combo.map((k) => catalog[k].name).join(' → ')}</strong>
              </p>
              <p>{d.tactic}</p>
            </>
          )}
          <h4>Điểm yếu</h4>
          <p>{d.weakness}</p>
          <button className="outline" onClick={edit}>
            <PencilRuler />
            Chỉnh bộ bài
          </button>
        </div>
        <div className="deck-inspect">
          {ids.map((id, i) => (
            <button key={id} onClick={() => inspect(i)} aria-label={catalog[id].name}>
              <Tile card={catalog[id]} count={list.filter((k) => id === k).length} />
            </button>
          ))}
        </div>
      </div>
      {index !== null && <CardDetail ids={ids} start={index} close={() => inspect(null)} />}
    </Modal>
  )
}

export default function Lobby({ settings, update, go, start }: MenuProps & { start: () => void }) {
  const [dialog, setDialog] = useState<'deck' | 'setup' | 'chronicle' | null>(null)
  const { selected, opponent } = settings
  const saved = settings.decks[selected]
  const deck = schools[selected]
  return (
    <main className="lobby">
      <div className="banners" role="group" aria-label="Chọn bộ bài">
        {decks.map((d, i) => (
          <button
            type="button"
            key={d.faction}
            onClick={() => update({ selected: d.faction })}
            className={'banner ' + d.faction}
            aria-pressed={selected === d.faction}
            aria-label={'Chọn ' + d.name}
            style={{ animationDelay: i * 55 + 'ms' }}
          >
            <svg className="cord" viewBox="0 0 180 56" fill="none" aria-hidden="true">
              <path d="M22 55 90 5l68 50" stroke="#382925" strokeWidth="3" />
              <path d="M22 54 90 4l68 50" stroke="#e6c280" strokeWidth="1" />
              <circle cx="90" cy="5" r="5.5" fill="#422a1c" stroke="#e8c77e" strokeWidth="1.5" />
            </svg>
            <span className="scroll-print">
              <Portrait faction={d.faction} poster />
              <span className="banner-copy">
                <Mark name={d.faction} />
                <span className="banner-title">{d.name}</span>
              </span>
            </span>
            {settings.decks[d.faction] && (
              <span className="custom-stamp" title="Bộ tùy chỉnh">
                <Wrench />
              </span>
            )}
            <span className="chosen">
              <Check />
            </span>
          </button>
        ))}
      </div>
      <section className={'departure ' + selected}>
        <h1>Chọn bộ bài</h1>
        <div className="deck-caption" key={selected} aria-live="polite">
          <h2>
            {deck.name}
            <Crest faction={selected} />
          </h2>
          <p className="deck-identity">{deck.identity}</p>
          <p className="deck-tale">{chronicles[selected].premise}</p>
          <button type="button" className="chronicle-open" onClick={() => setDialog('chronicle')}>
            <BookOpen />
            <span>
              <small>{realms[selected].name} · Sử ký bộ bài</small>
              <b>{chronicles[selected].title}</b>
            </span>
            <ChevronRight />
          </button>
        </div>
        <div className="lobby-controls">
          <button
            aria-label="Xem bộ bài"
            className="lobby-option list-open"
            onClick={() => setDialog('deck')}
          >
            <Layers3 />
            <span>
              <small>{saved ? 'Bộ tùy chỉnh' : DECK_SIZE + ' lá'}</small>
              <b>Xem bộ bài</b>
            </span>
            <ChevronRight />
          </button>
          <button
            className="lobby-option setup-open"
            onClick={() => setDialog('setup')}
            aria-label="Thiết lập trận đấu"
          >
            <span className="option-symbol">
              {opponent === 'random' ? <Shuffle /> : <Portrait faction={opponent} />}
            </span>
            <span>
              <small>Đối thủ máy</small>
              <b>{opponent === 'random' ? 'Ngẫu nhiên' : schools[opponent].name}</b>
            </span>
            <ChevronDown />
          </button>
        </div>
        <button className="start" onClick={start}>
          <Swords />
          Vào trận
        </button>
      </section>
      {dialog === 'deck' && (
        <DeckInfo
          faction={selected}
          list={saved ?? starters(selected)}
          close={() => setDialog(null)}
          edit={() => go('builder')}
        />
      )}
      {dialog === 'chronicle' && <Chronicle faction={selected} close={() => setDialog(null)} />}
      {dialog === 'setup' && (
        <Lineup settings={settings} update={update} close={() => setDialog(null)} />
      )}
    </main>
  )
}
