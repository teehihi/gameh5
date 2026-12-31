import { useState } from 'react'
import {
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  Eye,
  Layers3,
  PencilRuler,
  Shuffle,
  Swords,
  Wrench,
} from 'lucide-react'
import { catalog, decks, schools, starters, type Faction } from '../engine/catalog'
import { Mark, Tools, Modal, Portrait, Flourish, Crest } from './kit'
import { CardDetail, Tile } from './Card'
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
      <nav>
        <img src="./ui/compass.svg" width="58" height="58" className="compass" alt="" />
        <i className="nav-sep" />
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
          <p className="story">{d.story}</p>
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
  const [dialog, setDialog] = useState<'deck' | 'setup' | null>(null)
  const { selected, opponent } = settings
  const saved = settings.decks[selected]
  return (
    <main className="lobby">
      <div className="lobby-heading">
        <Flourish />
        <h1>Chọn bộ bài</h1>
        <Flourish className="rev" />
      </div>
      <div className="banners">
        {decks.map((d, i) => (
          <button
            type="button"
            key={d.faction}
            onClick={() => update({ selected: d.faction })}
            className={'banner ' + d.faction}
            aria-pressed={selected === d.faction}
            aria-label={'Chọn ' + d.name}
            style={{ animationDelay: i * 65 + 'ms' }}
          >
            <span className="banner-outline" />
            <span className="banner-inner">
              <Portrait faction={d.faction} poster />
              <span className="banner-shade" />
              <span className="banner-rule" />
              <span className="banner-copy">
                <span className="crest-line">
                  <i />
                  <Crest faction={d.faction} />
                  <i />
                </span>
                <span className="banner-title">{d.name}</span>
                <span className="banner-desc">{d.identity}</span>
                <span className="banner-end">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="sheen" />
            </span>
            {settings.decks[d.faction] && (
              <span className="custom-stamp" title="Bộ tùy chỉnh">
                <Wrench />
              </span>
            )}
            <span className="chosen">
              <Check strokeWidth={3} />
            </span>
          </button>
        ))}
      </div>
      <div className="lobby-controls">
        <button
          aria-label="Xem bộ bài"
          className="lobby-option list-open"
          onClick={() => setDialog('deck')}
        >
          <span className="option-symbol">
            <Eye />
          </span>
          <span>
            <small>{saved ? 'Bộ tùy chỉnh' : '24 lá bài'}</small>
            <b>Xem bộ bài</b>
          </span>
        </button>
        <button className="gold start" onClick={start}>
          <Swords />
          Vào trận
        </button>
        <button
          className="lobby-option setup-open"
          onClick={() => setDialog('setup')}
          aria-label="Thiết lập trận đấu"
        >
          <span className="option-symbol">
            {opponent === 'random' ? <Bot /> : <Portrait faction={opponent} />}
          </span>
          <span>
            <small>Đối thủ máy</small>
            <b>
              {opponent === 'random' ? 'Ngẫu nhiên' : schools[opponent].name}
              <ChevronDown size={16} />
            </b>
          </span>
        </button>
      </div>
      {dialog === 'deck' && (
        <DeckInfo
          faction={selected}
          list={saved ?? starters(selected)}
          close={() => setDialog(null)}
          edit={() => go('builder')}
        />
      )}
      {dialog === 'setup' && (
        <Lineup settings={settings} update={update} close={() => setDialog(null)} />
      )}
    </main>
  )
}
