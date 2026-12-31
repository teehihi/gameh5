import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { type Card } from '../engine/catalog'
import type { Selection } from './selection'

interface Drag {
  pointer: number
  item: Selection
  card: Card
  x: number
  y: number
  zone?: string
}

export function useDrag(
  onPick: (item: Selection) => void,
  onDrop: (item: Selection, zone: string) => void,
) {
  const tracking = useRef<Drag | null>(null)
  const active = useRef(false)
  const afterDrop = useRef(0)
  const [drag, setDrag] = useState<Drag | null>(null)
  const zoneAt = (e: ReactPointerEvent<HTMLButtonElement>) =>
    document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-zone]')?.dataset.zone
  function stop() {
    active.current = false
    tracking.current = null
    setDrag(null)
  }
  function handle(item: Selection, card: Card, enabled: boolean, click: () => void) {
    return {
      onClick: () => {
        if (performance.now() >= afterDrop.current) click()
      },
      onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (!enabled || !e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        tracking.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, item, card }
      },
      onPointerMove: (e: ReactPointerEvent<HTMLButtonElement>) => {
        const start = tracking.current
        if (!start || e.pointerId !== start.pointer) return
        if (!active.current) {
          if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9) return
          active.current = true
          onPick(start.item)
        }
        setDrag({ ...start, x: e.clientX, y: e.clientY, zone: zoneAt(e) })
      },
      onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (!tracking.current || tracking.current.pointer !== e.pointerId) return
        if (active.current) {
          afterDrop.current = performance.now() + 160
          const zone = zoneAt(e)
          if (zone) onDrop(tracking.current.item, zone)
        }
        stop()
      },
      onPointerCancel: stop,
      onLostPointerCapture: stop,
    }
  }
  return { drag, handle }
}
export type DragControls = ReturnType<typeof useDrag>
