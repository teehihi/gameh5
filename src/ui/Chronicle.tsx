import { useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { catalog, schools, type Faction } from '../engine/catalog'
import { chronicles, realms } from '../engine/realms'
import { Mark, Modal, Portrait } from './kit'
import { CardDetail, Tile } from './Card'

export default function Chronicle({ faction, close }: { faction: Faction; close: () => void }) {
  const realm = realms[faction]
  const story = chronicles[faction]
  const [chapter, setChapter] = useState(0)
  const [inspect, setInspect] = useState<number | null>(null)
  const current = story.chapters[chapter]
  return (
    <Modal
      title={
        <>
          <BookOpen /> Sử ký · {schools[faction].name}
        </>
      }
      label={'Sử ký ' + story.title}
      className={'chronicle ' + faction}
      close={close}
    >
      <div className="chronicle-spread">
        <aside className="chronicle-cover">
          <span className="chronicle-cover-art">
            <Portrait faction={faction} poster />
          </span>
          <div className="chronicle-stamp">
            <Mark name={faction} />
            <small>Cõi {realm.mark}</small>
          </div>
          <div className="chronicle-place">
            <MapPin size={15} /> {realm.name}
          </div>
          <h3>{story.title}</h3>
          <p>{realm.story}</p>
          <span className="chronicle-caption">{realm.caption}</span>
        </aside>
        <article className="chronicle-page">
          <nav aria-label="Chọn chương" className="chapter-tabs">
            {story.chapters.map((c, i) => (
              <button key={c.title} aria-pressed={chapter === i} onClick={() => setChapter(i)}>
                Chương {i + 1}
              </button>
            ))}
          </nav>
          <div key={chapter} className="chapter-content">
            <div className="chapter-heading">
              <span>
                Sử ký {schools[faction].name} · {chapter + 1}/{story.chapters.length}
              </span>
              <h4>{current.title}</h4>
              <p>{current.text}</p>
            </div>
            <div className="chapter-cards" role="group" aria-label="Các lá bài trong chương">
              {current.cards.map((id, i) => (
                <button
                  key={id}
                  aria-label={'Câu chuyện ' + catalog[id].name}
                  onClick={() => setInspect(i)}
                >
                  <Tile card={catalog[id]} />
                </button>
              ))}
            </div>
            <p className="chapter-note">
              Chạm vào từng lá để đọc vai trò, xuất xứ và tác dụng của nó trong câu chuyện.
            </p>
          </div>
          <footer className="chapter-nav">
            <button
              className="icon"
              aria-label="Chương trước"
              disabled={chapter === 0}
              onClick={() => setChapter((i) => i - 1)}
            >
              <ChevronLeft />
            </button>
            <span>
              {chapter + 1} / {story.chapters.length}
            </span>
            <button
              className="outline"
              aria-label="Chương tiếp"
              disabled={chapter === story.chapters.length - 1}
              onClick={() => setChapter((i) => i + 1)}
            >
              Chương tiếp <ChevronRight />
            </button>
          </footer>
        </article>
      </div>
      {inspect !== null && (
        <CardDetail ids={current.cards} start={inspect} close={() => setInspect(null)} />
      )}
    </Modal>
  )
}
