import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { X, Maximize, Minimize, Volume2, VolumeX, CircleHelp } from 'lucide-react'
import { type Card, type Faction, cards } from '../engine/catalog'

type Sigil = Faction | Card['kind'] | 'atk' | 'def' | 'rare' | 'tide' | 'buried'
const marks = document.documentElement.hasAttribute('data-portable') ? '#' : './ui/marks.svg#'
export function Mark({ name, className = '' }: { name: Sigil; className?: string }) {
  return (
    <svg aria-hidden="true" className={'mark ' + className} viewBox="0 0 64 64">
      <use href={marks + name} />
    </svg>
  )
}

// Focus points in the square original. In a wide hand slot, keep eyes
// above the name strip. Tall banners use the same art without stretching.
const focus: Record<string, [number, number]> = {
  'moon-mien': [0.61, 0.31],
  'moon-dan': [0.52, 0.32],
  'moon-buom': [0.51, 0.39],
  'moon-an': [0.59, 0.32],
  'moon-luoi': [0.5, 0.62],
  'moon-thuc': [0.47, 0.37],
  'wild-loc': [0.55, 0.35],
  'wild-ly': [0.63, 0.57],
  'wild-gau': [0.6, 0.29],
  'wild-long': [0.68, 0.33],
  'wild-cong': [0.69, 0.3],
  'sun-kha': [0.61, 0.37],
  'sun-khien': [0.56, 0.38],
  'sun-thuong': [0.55, 0.4],
  'sun-cung': [0.48, 0.41],
  'sun-bua': [0.48, 0.3],
  'sun-co': [0.5, 0.42],
  'gear-khoi': [0.53, 0.32],
  'gear-rua': [0.68, 0.4],
  'gear-duoi': [0.57, 0.33],
  'gear-tho': [0.55, 0.31],
  'gear-cang': [0.49, 0.4],
  'gear-den': [0.55, 0.39],
}

export function Art({ card, poster = false }: { card: Card; poster?: boolean }) {
  const { sheet, column, row } = card.art
  const rows = { captains: 1, companions: 3, allies: 3, rites: 4 }[sheet]
  const [x, y] = focus[card.id] ?? [0.5, 0.5]
  const style = {
    '--ink-x': x,
    '--ink-y': y,
    backgroundSize: '400% ' + rows * 100 + '%',
    backgroundPosition: (column / 3) * 100 + '% ' + (rows === 1 ? 0 : (100 * row) / (rows - 1)) + '%',
  } as CSSProperties
  return (
    <span
      aria-hidden="true"
      data-art={card.id}
      className={'art print-' + card.faction + ' ' + sheet + (poster ? ' poster' : '')}
    >
      <i style={style} />
    </span>
  )
}
const legends = Object.fromEntries(cards.filter((c) => c.rarity === 'legend').map((c) => [c.faction, c]))
export function Portrait({ faction, poster }: { faction: Faction; poster?: boolean }) {
  return <Art card={legends[faction]} poster={poster} />
}

export function Crest({ faction }: { faction: Faction }) {
  return (
    <span className={'crest ' + faction}>
      <Mark name={faction} />
    </span>
  )
}
export function Flourish({ className = '' }: { className?: string }) {
  return (
    <svg className={'flourish ' + className} aria-hidden="true" viewBox="0 0 144 24" fill="currentColor">
      <path
        d="m0 12 99-1 9 1-9 1zm100 0 10-3 8 3-8 3zm17 0 10-8 10 8-10 8zm3 0 7 5 7-5-7-5zm4 0 3-2 3 2-3 2zm14 0 3-3 3 3-3 3Z"
        fillRule="evenodd"
      />
      <path d="M88 7h18q15 1 21-7-4 10-21 8Zm0 10h18q15-1 21 7-4-10-21-8Z" opacity=".8" />
    </svg>
  )
}

export function Modal({
  title,
  close,
  children,
  className = '',
  label,
}: {
  title: ReactNode
  close: () => void
  children: ReactNode
  className?: string
  label?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = ref.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label ?? (typeof title === 'string' ? title : undefined)}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      className={'modal ' + className}
    >
      <div className="modal-body">
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon plain" type="button" onClick={close} aria-label="Đóng">
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Tools({
  audio,
  toggleAudio,
  help,
  children,
}: {
  audio: boolean
  toggleAudio: () => void
  help: () => void
  children?: ReactNode
}) {
  const [full, setFull] = useState(!!document.fullscreenElement)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    function status() {
      setFull(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', status)
    return () => document.removeEventListener('fullscreenchange', status)
  }, [])
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setFailed(true)
    }
  }
  return (
    <div className="tools">
      <button
        type="button"
        className="icon help-btn"
        title="Hướng dẫn"
        aria-label="Hướng dẫn"
        onClick={help}
      >
        <CircleHelp />
        <span>Hướng dẫn</span>
      </button>
      <button
        type="button"
        className="icon"
        title={audio ? 'Tắt âm thanh' : 'Bật âm thanh'}
        aria-label={audio ? 'Tắt âm thanh' : 'Bật âm thanh'}
        onClick={toggleAudio}
      >
        {audio ? <Volume2 /> : <VolumeX />}
      </button>
      {document.fullscreenEnabled && !failed && (
        <button
          type="button"
          className="icon fullscreen-btn"
          title={full ? 'Thu nhỏ' : 'Toàn màn hình'}
          aria-label={full ? 'Thu nhỏ' : 'Toàn màn hình'}
          onClick={() => void fullscreen()}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      )}
      {children}
    </div>
  )
}

export function Particles() {
  return (
    <div className="dust" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 67) % 100) + '%',
            top: ((i * 29) % 100) + '%',
            animationDelay: -(i * 1.5) + 's',
            animationDuration: 9 + (i % 8) + 's',
          }}
        />
      ))}
    </div>
  )
}
