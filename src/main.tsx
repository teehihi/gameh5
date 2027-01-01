import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/be-vietnam-pro/latin-400.css'
import '@fontsource/be-vietnam-pro/vietnamese-400.css'
import '@fontsource/be-vietnam-pro/latin-500.css'
import '@fontsource/be-vietnam-pro/vietnamese-500.css'
import '@fontsource/be-vietnam-pro/latin-600.css'
import '@fontsource/be-vietnam-pro/vietnamese-600.css'
import '@fontsource/be-vietnam-pro/latin-700.css'
import '@fontsource/be-vietnam-pro/vietnamese-700.css'
import '@fontsource/lora/latin-600.css'
import '@fontsource/lora/vietnamese-600.css'
import '@fontsource/lora/latin-700.css'
import '@fontsource/lora/vietnamese-700.css'
import './styles/base.css'
import './styles/lobby.css'
import './styles/cards.css'
import './styles/battle.css'
import './styles/effects.css'
import './styles/arena-table.css'
import './styles/summon-stage.css'
import './styles/realm-arena.css'
import './styles/chronicle.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (
  import.meta.env.PROD &&
  !document.documentElement.hasAttribute('data-portable') &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => console.warn('Không thể lưu bản ngoại tuyến.'))
  })
}
