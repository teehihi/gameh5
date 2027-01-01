import { useState, useMemo } from 'react'
import { ArrowLeft, Check, FilterX, Minus, Plus, RotateCcw, Save, Search, X } from 'lucide-react'
import {
  catalog,
  cards,
  copyLimit,
  DECK_SIZE,
  decks,
  schools,
  starters,
  validateDeck,
  type Card,
  type Faction,
} from '../engine/catalog'
import { kindText } from '../engine/text'
import { Mark, Modal, Art } from './kit'
import { Tile, CardDetail } from './Card'
import type { MenuProps } from './Lobby'
import '../styles/library.css'

type Kind = 'all' | Card['kind']
function Factions({
  value,
  onChange,
  all = false,
}: {
  value: Faction | 'all'
  onChange: (f: Faction | 'all') => void
  all?: boolean
}) {
  return (
    <div className="faction-tabs" role="group" aria-label="Phe">
      {all && (
        <button onClick={() => onChange('all')} aria-pressed={value === 'all'}>
          Tất cả
        </button>
      )}
      {decks.map((d) => (
        <button
          key={d.faction}
          className={d.faction}
          aria-pressed={value === d.faction}
          onClick={() => onChange(d.faction)}
        >
          <Mark name={d.faction} />
          {d.name}
        </button>
      ))}
    </div>
  )
}
function TypeFilter({ kind, set }: { kind: Kind; set: (k: Kind) => void }) {
  return (
    <div className="kind-filter" role="group" aria-label="Loại lá bài">
      {(['all', 'unit', 'spell', 'trap'] as const).map((k) => (
        <button key={k} onClick={() => set(k)} aria-pressed={kind === k}>
          {k === 'all' ? (
            'Mọi loại'
          ) : (
            <>
              <Mark name={k} />
              {kindText[k]}
            </>
          )}
        </button>
      ))}
    </div>
  )
}
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')

export function Collection() {
  const [faction, filter] = useState<Faction | 'all'>('all')
  const [kind, setKind] = useState<Kind>('all')
  const [search, setSearch] = useState('')
  const [index, inspect] = useState<number | null>(null)
  const list = cards.filter(
    (c) =>
      (faction === 'all' || c.faction === faction) &&
      (kind === 'all' || c.kind === kind) &&
      plain(c.name).includes(plain(search.trim())),
  )
  return (
    <main className="library">
      <header className="library-head">
        <h1>
          Bộ sưu tập{' '}
          <small aria-live="polite">
            {list.length} / {cards.length}
          </small>
        </h1>
        <label className="search">
          <Search />
          <input
            placeholder="Tìm tên lá bài"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm tên lá bài"
            maxLength={64}
          />
          {search && (
            <button aria-label="Xóa tìm kiếm" onClick={() => setSearch('')}>
              <X />
            </button>
          )}
        </label>
      </header>
      <div className="filters">
        <Factions value={faction} onChange={filter} all />
        <TypeFilter kind={kind} set={setKind} />
      </div>
      {list.length ? (
        <div className="card-grid" key={faction + kind + search}>
          {list.map((c, i) => (
            <button className="tile-button" key={c.id} aria-label={c.name} onClick={() => inspect(i)}>
              <Tile card={c} />
            </button>
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Không có lá nào khớp.</p>
          <button
            className="outline"
            onClick={() => {
              setKind('all')
              filter('all')
              setSearch('')
            }}
          >
            <FilterX />
            Xóa bộ lọc
          </button>
        </div>
      )}
      {index !== null && (
        <CardDetail ids={list.map((c) => c.id)} start={index} close={() => inspect(null)} />
      )}
    </main>
  )
}

const compare = (a: string[], b: string[]) => [...a].sort().join(',') === [...b].sort().join(',')
export function Builder({
  settings,
  update,
  go,
  setDirty,
}: MenuProps & { setDirty: (v: boolean) => void }) {
  const faction = settings.selected
  const [kind, setKind] = useState<Kind>('all')
  const original = useMemo(() => settings.decks[faction] ?? starters(faction), [faction, settings.decks])
  const [list, setList] = useState(original)
  const [index, inspect] = useState<number | null>(null)
  const [saved, mark] = useState(false)
  const [switchTo, setSwitch] = useState<Faction | null>(null)
  const [reset, setReset] = useState(false)
  const changed = !compare(original, list)
  const pool = cards.filter((c) => c.faction === faction)
  const subset = pool.filter((c) => kind === 'all' || c.kind === kind)
  const count = (id: string) => list.filter((x) => x === id).length
  const change = (newList: string[]) => {
    setList(newList)
    mark(false)
    setDirty(!compare(original, newList))
  }
  const switchDeck = (f: Faction) => {
    update({ selected: f })
    setList(settings.decks[f] ?? starters(f))
    setKind('all')
    setDirty(false)
    setSwitch(null)
    mark(false)
  }
  const error = validateDeck(list, faction)
  const composition = (['unit', 'spell', 'trap'] as const).map((kind) => ({
    kind,
    total: list.filter((id) => catalog[id].kind === kind).length,
  }))
  const save = () => {
    if (error) return
    const copies = { ...settings.decks }
    if (compare(list, starters(faction))) delete copies[faction]
    else copies[faction] = pool.flatMap((c) => Array<string>(count(c.id)).fill(c.id))
    update({ decks: copies })
    mark(true)
    setDirty(false)
  }
  const stepper = (c: Card) => {
    const n = count(c.id)
    return (
      <div className="stepper">
        <button
          aria-label={'Bớt ' + c.name}
          disabled={!n}
          onClick={() => change(list.filter((_, i) => i !== list.indexOf(c.id)))}
        >
          <Minus />
        </button>
        <b>
          {n}
          <span> / {copyLimit(c)}</span>
        </b>
        <button
          aria-label={'Thêm ' + c.name}
          disabled={n >= copyLimit(c) || list.length >= DECK_SIZE}
          onClick={() => change([...list, c.id])}
        >
          <Plus />
        </button>
      </div>
    )
  }
  return (
    <main className="library builder">
      <header className="library-head">
        <h1>Xây bộ bài</h1>
        <Factions
          value={faction}
          onChange={(f) => {
            if (f !== 'all' && f !== faction) {
              if (changed) setSwitch(f)
              else switchDeck(f)
            }
          }}
        />
      </header>
      <div className="editor">
        <section className="pool">
          <div className="filters">
            <TypeFilter kind={kind} set={setKind} />
            <span>Giới hạn 3 bản · Chủ lực 2 bản</span>
          </div>
          <div className="card-grid" key={kind + faction}>
            {subset.map((c) => (
              <div key={c.id} className="edit-tile">
                <button
                  className="tile-button"
                  aria-label={c.name}
                  onClick={() => inspect(pool.indexOf(c))}
                >
                  <Tile card={c} />
                </button>
                {stepper(c)}
              </div>
            ))}
          </div>
        </section>
        <aside className={'list-panel ' + faction}>
          <div className="deck-cover">
            <h2>
              <Mark name={faction} /> {schools[faction].name}
              <strong data-ready={!error}>
                {list.length} <small>/ {DECK_SIZE}</small>
              </strong>
            </h2>
            <div className="deck-meter" aria-hidden="true">
              {composition.map(({ kind, total }) => (
                <i key={kind} className={kind} style={{ flexGrow: total }} />
              ))}
              <i style={{ flexGrow: DECK_SIZE - list.length }} />
            </div>
            <div className="deck-summary">
              {composition.map(({ kind, total }) => (
                <span key={kind} className={kind}>
                  <Mark name={kind} />
                  {total} {kindText[kind]}
                </span>
              ))}
            </div>
          </div>
          <div className="deck-rows" key={faction}>
            {pool.map(
              (c, i) =>
                count(c.id) > 0 && (
                  <div key={c.id} className="deck-row">
                    <button className="name-row" onClick={() => inspect(i)}>
                      <span>
                        <Art card={c} />
                      </span>
                      {c.name}
                    </button>
                    {stepper(c)}
                  </div>
                ),
            )}
          </div>
          <div className="edit-actions">
            <small role="status" data-invalid={!!error}>
              {error ??
                (saved
                  ? 'Đã lưu bộ bài.'
                  : changed
                    ? 'Thay đổi chưa lưu.'
                    : 'Bớt một lá trước khi thêm lá khác.')}
            </small>
            <div>
              <button
                onClick={() => setReset(true)}
                disabled={compare(list, starters(faction))}
                className="icon"
                aria-label="Khôi phục bộ gốc"
                title="Khôi phục bộ gốc"
              >
                <RotateCcw />
              </button>
              {saved && !changed ? (
                <button className="gold small" onClick={() => go('lobby')}>
                  <ArrowLeft />
                  Về đấu trường
                </button>
              ) : (
                <button className="gold small" disabled={!!error || !changed} onClick={save}>
                  <Save />
                  Lưu bộ bài
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
      {index !== null && (
        <CardDetail
          ids={pool.map((c) => c.id)}
          start={index}
          close={() => inspect(null)}
          footer={(c) => (
            <div className="detail-edit">
              {stepper(c)}
              <span>
                {list.length}/{DECK_SIZE} lá
              </span>
            </div>
          )}
        />
      )}
      {(switchTo || reset) && (
        <Modal
          title={reset ? 'Khôi phục bộ gốc?' : 'Đổi phe?'}
          className="confirm"
          close={() => {
            setSwitch(null)
            setReset(false)
          }}
        >
          <p>
            {reset
              ? 'Thay danh sách đang chỉnh bằng 24 lá ban đầu. Chọn Lưu bộ bài để xác nhận thay đổi.'
              : 'Các thay đổi chưa lưu của phe hiện tại sẽ bị bỏ.'}
          </p>
          <footer>
            <button
              className="outline"
              onClick={() => {
                setSwitch(null)
                setReset(false)
              }}
            >
              Hủy
            </button>
            <button
              className="gold small"
              onClick={() => {
                if (reset) {
                  change(starters(faction))
                  setReset(false)
                } else if (switchTo) switchDeck(switchTo)
              }}
            >
              <Check />
              Đồng ý
            </button>
          </footer>
        </Modal>
      )}
    </main>
  )
}
