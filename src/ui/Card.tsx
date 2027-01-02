import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, MapPin, ZoomIn, ArrowLeft } from 'lucide-react'
import { catalog, schools, type Card } from '../engine/catalog'
import { cardType, condition, effectText, rarityText } from '../engine/text'
import { cardOrigin } from '../engine/realms'
import { Art, Mark, Modal } from './kit'
import { printableEnergy, printProof, type CardFinish } from './cardFinish'

export function Values({
  atk,
  def,
  active,
}: {
  atk: number
  def: number
  active?: 'attack' | 'defense'
}) {
  return (
    <span className={'stats ' + (active ?? '')}>
      <span aria-label={'ATK ' + atk} className="atk">
        <Mark name="atk" />
        {atk}
      </span>
      <span aria-label={'DEF ' + def} className="def">
        <Mark name="def" />
        {def}
      </span>
    </span>
  )
}

export function Tile({
  card,
  hand = false,
  count,
  finish,
}: {
  card: Card
  hand?: boolean
  count?: number
  finish?: CardFinish
}) {
  const { kind, faction, rarity } = card
  // A cosmetic proof is only active through an explicit preview link.
  // The three existing gameplay rarities do not imply a five-tier badge.
  const { tag, frame, energy } = finish ?? printProof
  const bolts = kind === 'unit' ? printableEnergy(energy) : undefined
  return (
    <span
      className={['tile', kind, faction, rarity, hand ? 'compact' : ''].join(' ')}
      data-frame={kind === 'unit' ? frame : undefined}
    >
      <span className="tile-paint">
        <Art card={card} />
      </span>
      <span className="tile-frame" />
      <span className="tile-label">
        <span className="tile-name" style={{ fontSize: Math.min(7.25, 124 / card.name.length) + 'cqw' }}>
          {card.name}
        </span>
        <span className="type-badge" aria-label={cardType(card)}>
          <Mark name={kind} />
        </span>
        {kind === 'unit' ? (
          <Values atk={card.atk} def={card.def} />
        ) : (
          <span className="kind-name">{kind === 'spell' ? 'Bài Phép' : 'Bài Bẫy'}</span>
        )}
      </span>
      {bolts && (
        <span className="energy-rail" role="img" aria-label={'Cấp năng lượng ' + bolts}>
          {Array.from({ length: bolts }, (_, index) => (
            <i key={index} />
          ))}
        </span>
      )}
      {tag && <span className="card-tag" data-tag={tag} role="img" aria-label={'Huy hiệu ' + tag} />}
      {count !== undefined && <span className="tile-count">×{count}</span>}
    </span>
  )
}

export function CardRules({ card }: { card: Card }) {
  return (
    <>
      {card.kind === 'unit' && (
        <p>
          <b>Triệu hồi</b>
          {condition(card)}
        </p>
      )}
      {card.ability.when !== 'none' && (
        <p>
          <b>{card.kind === 'trap' ? 'Kích hoạt' : 'Hiệu ứng'}</b>
          {effectText(card)}
        </p>
      )}
      {card.kind === 'trap' && (
        <p className="subtext">Đặt úp. Tự lật từ lượt sau khi đủ điều kiện, sau đó rời sân.</p>
      )}
      {card.kind === 'spell' && card.ability.when === 'present' && (
        <p className="subtext">Chiếm 1 ô hàng sau. Có thể thu hồi vào khu đã dùng khi chuẩn bị.</p>
      )}
    </>
  )
}

type DetailProps = {
  ids: string[]
  start?: number
  close: () => void
  footer?: (c: Card) => ReactNode
  liveStats?: ReactNode
}
export function CardDetail({ ids, start = 0, close, footer, liveStats }: DetailProps) {
  const [index, setIndex] = useState(start)
  const [painting, setPainting] = useState(false)
  const card = catalog[ids[index]]
  const origin = cardOrigin(card)
  const count = ids.length
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') setIndex((i) => (i + count - 1) % count)
      if (event.key === 'ArrowRight') setIndex((i) => (i + 1) % count)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [count])
  const navigation = count > 1 && (
    <div className="detail-nav">
      <button
        className="icon"
        aria-label="Lá trước"
        onClick={() => setIndex((index - 1 + count) % count)}
      >
        <ChevronLeft />
      </button>
      <span>
        {index + 1} / {count}
      </span>
      <button className="icon" aria-label="Lá sau" onClick={() => setIndex((index + 1) % count)}>
        <ChevronRight />
      </button>
    </div>
  )
  if (painting) {
    const back = () => setPainting(false)
    return (
      <Modal title={card.name} className={'painting ' + card.faction} close={back}>
        <button type="button" className="painting-print" aria-label="Thu nhỏ tranh" onClick={back}>
          <Art card={card} />
        </button>
        <div className="painting-caption">
          <span className="painting-location">
            <MapPin />
            {origin.location}
          </span>
          <p>{card.flavor}</p>
          {navigation}
          <button type="button" className="outline" onClick={back}>
            <ArrowLeft />
            Về lá bài
          </button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title="Chi tiết lá bài" className={'card-detail ' + card.faction} close={close}>
      <div className="detail-grid" key={card.id}>
        <button
          type="button"
          className="large-wrap"
          aria-label="Xem tranh"
          onClick={() => setPainting(true)}
        >
          <Tile card={card} />
          <span className="open-painting">
            <ZoomIn /> Xem tranh
          </span>
        </button>
        <div className="detail-copy">
          <div className="detail-meta">
            <Mark name={card.faction} />
            {schools[card.faction].name}
            <em /> {cardType(card)} <em />
            <span className={card.rarity}>{rarityText[card.rarity]}</span>
          </div>
          <h3>{card.name}</h3>
          {liveStats ??
            (card.kind === 'unit' && (
              <div className="detail-stats">
                <span>
                  <Mark name="atk" />
                  ATK <b>{card.atk}</b>
                </span>
                <span>
                  <Mark name="def" />
                  DEF <b>{card.def}</b>
                </span>
              </div>
            ))}
          <div className="rules">
            <CardRules card={card} />
          </div>
          <div className="card-lore">
            <span>
              <MapPin size={14} /> {origin.name} · {origin.location}
            </span>
            <p>{origin.lore}</p>
          </div>
          <div className="flavor">
            <Sparkles size={16} />
            {card.flavor}
          </div>
          {footer?.(card)}
        </div>
      </div>
      {navigation}
    </Modal>
  )
}
