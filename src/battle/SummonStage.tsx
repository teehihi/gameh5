import { useEffect, useRef } from 'react'
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MODELS } from './summonModels'

type Figurine = { group: Group; shadow: Mesh; entered: number; slot: HTMLElement }

function shade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31)
  g.addColorStop(0, 'rgba(0,0,0,.65)')
  g.addColorStop(0.44, 'rgba(0,0,0,.38)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

/**
 * One transparent WebGL renderer for the entire match. Each miniature is
 * rendered only within its own visual slot, never on top of another slot.
 * HTML still owns cards, labels, input and all gameplay state. If no model
 * exists or WebGL2 fails, the unmodified illustrated card remains playable.
 */
export function SummonStage({ active, paused }: { active: boolean; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])
  useEffect(() => {
    const surface = canvas.current
    const arena = surface?.parentElement
    if (!surface || !arena || !active) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({
        canvas: surface,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      })
    } catch {
      surface.dataset.state = 'fallback'
      return
    }
    surface.dataset.state = 'loading'
    const gl = renderer.getContext()
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    const rendererName = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : ''
    // Software rendering, e.g. remote desktops and otherwise GPU-less browsers,
    // is not a reason to drop controls or run the GPU at 24 fps indefinitely.
    let economical = /swiftshader|llvmpipe|software/i.test(rendererName)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, economical ? 0.82 : 1.35))
    renderer.setClearColor(new Color(0), 0)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.02
    renderer.autoClear = false
    const scene = new Scene()
    scene.add(new HemisphereLight(0xffefd9, 0x284e47, 1.65))
    const key = new DirectionalLight(0xffe3b8, 2.25)
    key.position.set(3, 6, 5)
    scene.add(key)
    const rim = new DirectionalLight(0xa5ece4, 0.86)
    rim.position.set(-4, 3, -4)
    scene.add(rim)
    const fill = new DirectionalLight(0xf2b867, 0.7)
    fill.position.set(-4, 2, 4)
    scene.add(fill)

    const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 50)
    camera.position.set(4.2, 3.4, 8)
    camera.lookAt(0, 1.14, 0)
    const shadowTex = shade()
    const shadowGeo = new PlaneGeometry(3.6, 1.5)
    const shadowMat = new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    const figures = new Map<string, Figurine>()
    const sources = new Map<string, Group>()
    const failed = new Set<string>()
    const loading = new Set<string>()
    const loader = new GLTFLoader()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let alive = true
    let raf = 0
    let previous = 0
    let lastWidth = 0
    let lastHeight = 0
    let renders = 0
    let signature = ''
    let costlyFrames = 0
    let assetChanged = true
    function clearSlots() {
      arena!
        .querySelectorAll('[data-model-rendered]')
        .forEach((slot) => slot.removeAttribute('data-model-rendered'))
    }
    function requestAsset(id: string) {
      if (sources.has(id) || loading.has(id) || failed.has(id)) return
      loading.add(id)
      loader.load(
        MODELS[id],
        (gltf) => {
          if (!alive) {
            gltf.scene.traverse((obj) => {
              if (obj instanceof Mesh) obj.geometry.dispose()
            })
            return
          }
          gltf.scene.traverse((obj) => {
            if (!(obj instanceof Mesh)) return
            for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
              if (material instanceof MeshStandardMaterial && material.metalness < 0.3) {
                material.roughness = Math.max(0.75, material.roughness)
              }
            }
          })
          const bounds = new Box3().setFromObject(gltf.scene)
          const center = bounds.getCenter(new Vector3())
          // Model feet and volume center share the same reference, so it can
          // lift from or land on the printed card rather than floating at random.
          gltf.scene.position.set(-center.x, -bounds.min.y, -center.z)
          const base = new Group()
          base.add(gltf.scene)
          sources.set(id, base)
          loading.delete(id)
          assetChanged = true
        },
        undefined,
        () => {
          loading.delete(id)
          failed.add(id)
          assetChanged = true
        },
      )
    }
    function stop() {
      alive = false
      cancelAnimationFrame(raf)
      clearSlots()
      surface!.dataset.state = 'fallback'
    }
    const lost = (event: Event) => {
      event.preventDefault()
      stop()
    }
    surface.addEventListener('webglcontextlost', lost)

    function frame(now: number) {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      // Never monopolize a phone's refresh budget. Hidden tabs and modals do
      // not spin up a draw loop; reduced-motion users get a static sculpture.
      if (document.hidden || (pausedRef.current && renders > 0)) return
      if (now - previous < (motion.matches || economical ? 125 : 41)) return
      previous = now
      const root = arena!.getBoundingClientRect()
      const w = Math.round(root.width),
        h = Math.round(root.height)
      if (w < 1 || h < 1) return
      const slots = [...arena!.querySelectorAll<HTMLElement>('[data-summon-model]')]
      if (motion.matches || economical) {
        const stillRising = !motion.matches && [...figures.values()].some((f) => now - f.entered < 1150)
        const nextSignature = [
          w,
          h,
          ...slots.map((slot) => {
            const b = slot.querySelector('.summon-stage')!.getBoundingClientRect()
            return [
              slot.dataset.summonUid,
              slot.className,
              Math.round(b.x),
              Math.round(b.y),
              Math.round(b.width),
              Math.round(b.height),
            ].join(':')
          }),
        ].join('/')
        if (nextSignature === signature && !assetChanged && !stillRising) return
        signature = nextSignature
        assetChanged = false
      }
      if (w !== lastWidth || h !== lastHeight) {
        renderer.setSize(w, h, false)
        lastWidth = w
        lastHeight = h
      }
      const started = performance.now()
      renderer.setScissorTest(false)
      renderer.clear(true, true, true)
      const live = new Set<string>()
      renderer.setScissorTest(true)
      // Bounds are derived from actual card positions every frame, including
      // resize, portrait rotation, card placement, and attack CSS transforms.
      for (const slot of slots) {
        const id = slot.dataset.summonModel!
        const uid = slot.dataset.summonUid!
        live.add(uid)
        requestAsset(id)
        const original = sources.get(id)
        if (!original) continue
        let f = figures.get(uid)
        if (!f) {
          const group = original.clone(true)
          const shadow = new Mesh(shadowGeo, shadowMat)
          shadow.rotation.x = -Math.PI / 2
          shadow.position.y = 0.015
          scene.add(group, shadow)
          f = { group, shadow, entered: now, slot }
          figures.set(uid, f)
        }
        f.slot = slot
        const host = slot.querySelector<HTMLElement>('.summon-stage')
        if (!host) continue
        const rect = host.getBoundingClientRect()
        const left = Math.max(0, Math.round(rect.left - root.left))
        const bottom = Math.max(0, Math.round(root.bottom - rect.bottom))
        const cw = Math.min(w - left, Math.round(rect.width))
        const ch = Math.min(h - bottom, Math.round(rect.height))
        if (cw < 12 || ch < 12) continue
        for (const other of figures.values()) {
          other.group.visible = other.shadow.visible = other === f
        }
        const born = Math.min(1, (now - f.entered) / 1050)
        const ease = 1 - (1 - born) ** 3
        const lift = Math.sin(Math.PI * born) ** 1.4
        const t = now / 1000 + Number(uid) * 0.9
        const hit = slot.classList.contains('impact')
        const strike = slot.classList.contains('lunge')
        const guard = slot.classList.contains('defense')
        f.group.scale.setScalar(motion.matches ? 1 : 0.15 + 0.85 * ease + 0.035 * lift)
        const hovering = motion.matches || economical ? 0 : Math.sin(t * 1.8) * 0.055
        f.group.position.set(
          motion.matches
            ? 0
            : strike
              ? 0.17 + Math.sin(t * 18) * 0.14
              : hit
                ? Math.sin(t * 31) * 0.12
                : 0,
          0.03 + (motion.matches ? 0 : -0.63 * (1 - ease) + 0.12 * lift + hovering),
          0,
        )
        f.group.rotation.set(
          0,
          (guard ? -0.2 : 0.05) +
            (motion.matches ? 0 : -0.72 * (1 - ease) + (economical ? 0 : 0.055 * Math.sin(t * 0.8))),
          motion.matches ? 0 : strike ? -0.055 : 0,
        )
        camera.top = 1.24
        camera.bottom = -1.24
        const right = 1.24 * (cw / ch)
        camera.left = -right
        camera.right = right
        // Very small mobile tiles can be wider than usual; leave breathing room around the ears.
        camera.zoom = Math.min(1, right / 1.74)
        camera.updateProjectionMatrix()
        renderer.setViewport(left, bottom, cw, ch)
        renderer.setScissor(left, bottom, cw, ch)
        renderer.render(scene, camera)
        slot.dataset.modelRendered = 'true'
        renders++
      }
      for (const [uid, f] of figures) {
        if (live.has(uid)) continue
        f.slot.removeAttribute('data-model-rendered')
        scene.remove(f.group, f.shadow)
        figures.delete(uid)
      }
      surface!.dataset.state = failed.size && !renders ? 'fallback' : renders ? 'ready' : 'loading'
      if (!economical && performance.now() - started > 48 && ++costlyFrames >= 3) {
        economical = true
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1))
        lastWidth = lastHeight = 0
        assetChanged = true
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      clearSlots()
      surface.removeEventListener('webglcontextlost', lost)
      for (const source of sources.values()) {
        source.traverse((obj) => {
          if (!(obj instanceof Mesh)) return
          obj.geometry.dispose()
          for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) mat.dispose()
        })
      }
      shadowGeo.dispose()
      shadowMat.dispose()
      shadowTex.dispose()
      renderer.dispose()
      surface.dataset.state = 'idle'
    }
  }, [active])
  return <canvas ref={canvas} className="summon-canvas" aria-hidden="true" data-state="idle" />
}
