import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { factions, type Faction } from './engine/catalog'
import { type Rules } from './engine/model'
import { Modal, Particles } from './ui/kit'
import { Guide } from './ui/Guide'
import Lobby, { Header, type Page } from './ui/Lobby'
import { Builder, Collection } from './ui/Library'
import { loadSettings, saveSettings, type Settings } from './ui/preferences'
import { sound, setSoundEnabled } from './ui/sound'
import Battle from './battle/Battle'

const randomIndex = (n: number) => Math.floor(Math.random() * n)
function setup(settings: Settings, opponent?: Faction): Rules {
  const { selected, opponent: foe, order, decks } = settings
  const pool = factions.filter((f) => f !== selected)
  const ai = opponent ?? (foe === 'random' ? pool[randomIndex(pool.length)] : foe)
  return {
    seats: [{ faction: selected, list: decks[selected] }, { faction: ai }],
    first: order === 'random' ? (randomIndex(2) as 0 | 1) : order === 'player' ? 0 : 1,
    seed: randomIndex(2 ** 32),
    now: Date.now(),
  }
}
export default function App() {
  const [page, route] = useState<Page>('lobby')
  const [settings, configure] = useState(loadSettings)
  useEffect(() => setSoundEnabled(settings.audio), [settings.audio])
  const [game, launch] = useState<Rules | null>(null)
  const [guide, help] = useState(false)
  const [pending, navigate] = useState<Page | null>(null)
  const [dirty, setDirty] = useState(false)
  const [storageProblem, warn] = useState(false)
  const go = (next: Page) => {
    if (page === next) return
    if (dirty) {
      navigate(next)
      return
    }
    route(next)
  }
  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch }
    configure(next)
    warn(!saveSettings(next))
  }
  const menu = { settings, update, go }
  return (
    <div
      className={'app ' + (game ? 'in-battle' : 'screen-' + page)}
      onClickCapture={(e) => {
        if (settings.audio && (e.target as Element).closest('button:not(:disabled)')) sound('click')
      }}
    >
      <div className="harbor" />
      <Particles />
      {game ? (
        <Battle
          key={game.now + ':' + game.seed}
          setup={game}
          settings={settings}
          update={update}
          leave={() => launch(null)}
          again={() => launch(setup(settings, game.seats[1].faction))}
        />
      ) : (
        <>
          <Header {...menu} page={page} help={() => help(true)} />
          {page === 'lobby' && <Lobby {...menu} start={() => launch(setup(settings))} />}
          {page === 'collection' && <Collection />}
          {page === 'builder' && <Builder {...menu} setDirty={setDirty} />}
          {guide && <Guide close={() => help(false)} />}
          {pending && (
            <Modal title="Rời màn hình xây bài?" className="confirm" close={() => navigate(null)}>
              <p>Thay đổi chưa lưu sẽ bị bỏ. Bộ đã lưu trước đó vẫn được giữ.</p>
              <footer>
                <button className="outline" onClick={() => navigate(null)}>
                  Ở lại
                </button>
                <button
                  className="gold small"
                  onClick={() => {
                    route(pending)
                    setDirty(false)
                    navigate(null)
                  }}
                >
                  Rời đi
                  <ArrowRight />
                </button>
              </footer>
            </Modal>
          )}
        </>
      )}
      {storageProblem && (
        <button className="storage-error" onClick={() => warn(false)}>
          Trình duyệt đang chặn lưu. Thay đổi chỉ có hiệu lực trong phiên này. ×
        </button>
      )}
    </div>
  )
}
