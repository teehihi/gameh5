import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  Box3,
  CanvasTexture,
  Color,
  DataTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshToonMaterial,
  NearestFilter,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  SRGBColorSpace,
  Vector3,
  Euler,
  Quaternion,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { other, type Entry } from '../engine/model'
import { playerZone, unitZone } from './selection'
import { clashPose, reactionPose, CLASH_MS, CONTACT_MS } from './clashMotion'
import { MODELS } from './summonModels'
import { idleWindow, rigPose, type RigMode } from './rigMotion'

type Joint = { node: Object3D; rest: Quaternion; scale: Vector3 }
const articulated =
  /^(fox|crab)_(body|tail|bell|ear_[lr]|leg_[0-3]|legs_[lr]|arm_[lr]|finger_[lr]_[ab])$/
function collectJoints(group: Group) {
  const joints = new Map<string, Joint>()
  group.traverse((node) => {
    if (articulated.test(node.name))
      joints.set(node.name, { node, rest: node.quaternion.clone(), scale: node.scale.clone() })
  })
  return joints
}
const rotation = new Euler()
const offset = new Quaternion()
function applyRig(
  fig: Figurine,
  mode: RigMode,
  seconds: number,
  progress: number,
  idleWeight: number,
  seed: number,
) {
  const pose = rigPose(fig.model, mode, seconds, progress, idleWeight, seed)
  for (const [name, joint] of fig.joints) {
    const p = pose[name] ?? {}
    offset.setFromEuler(rotation.set(p.x ?? 0, p.y ?? 0, p.z ?? 0))
    joint.node.quaternion.copy(joint.rest).multiply(offset)
    joint.node.scale.copy(joint.scale)
    joint.node.scale.y *= 1 + (p.breath ?? 0)
  }
}

type Figurine = {
  group: Group
  shadow: Mesh
  entered: number
  slot: HTMLElement
  zone: string
  model: string
  joints: Map<string, Joint>
}
type Clash = {
  source: string
  destination: string
  at: number
  cancelled: boolean
  broken: Set<string>
  revision: number
  contactSent: boolean
}
type Bounds = { x: number; y: number; width: number; height: number }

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

function zoneElement(name: string) {
  return document.querySelector<HTMLElement>('[data-zone="' + name + '"]')
}
function boundsOf(zone: string): Bounds | null {
  const el = zoneElement(zone)
  if (!el) return null
  const r = el.getBoundingClientRect()
  // A 3D stage occupies the same picture-size area whether a target survived
  // or its authoritative game state already removed the card.
  return {
    x: r.x - r.width * 0.035,
    y: r.y - r.height * 0.12,
    width: r.width * 1.07,
    height: r.height * 0.84,
  }
}

/** One transparent WebGL renderer. Slot positions are measured from the real
 * board. An attack is a short one-shot 3D movement between those coordinates;
 * the rule engine has already resolved the move and never waits on this layer.
 * Destroyed figures are kept briefly for the visual recoil, then released.
 */
export function SummonStage({
  active,
  paused,
  aiTurn,
  events,
  revision,
  onContact,
}: {
  active: boolean
  paused: boolean
  aiTurn: boolean
  events: Entry[]
  revision: number
  onContact: (revision: number) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const aiRef = useRef(aiTurn)
  useEffect(() => {
    aiRef.current = aiTurn
  }, [aiTurn])
  const contactRef = useRef(onContact)
  useEffect(() => {
    contactRef.current = onContact
  }, [onContact])
  const clashRef = useRef<Clash | null>(null)
  const seen = useRef(-1)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])
  useLayoutEffect(() => {
    if (seen.current === revision) return
    seen.current = revision
    const attack = events.find((e) => e.type === 'attack' && e.lane !== undefined)
    if (!attack) return
    canvas.current?.removeAttribute('data-contact-fired')
    const foe = other(attack.seat)
    clashRef.current = {
      source: unitZone(attack.seat, attack.lane!),
      destination: attack.target == null ? playerZone(foe) : unitZone(foe, attack.target),
      at: performance.now(),
      revision,
      contactSent: false,
      cancelled: events.some((e) => e.type === 'cancel'),
      broken: new Set(
        events.flatMap((e) =>
          e.type === 'break' && e.lane !== undefined ? [unitZone(e.seat, e.lane)] : [],
        ),
      ),
    }
  }, [events, revision])
  useEffect(() => {
    const surface = canvas.current
    const arena = surface?.parentElement
    if (!surface || !arena || !active) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({
        canvas: surface,
        alpha: true,
        antialias: false,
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
    let economical = /swiftshader|llvmpipe|software/i.test(rendererName)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, economical ? 0.9 : 1.35))
    renderer.setClearColor(new Color(0), 0)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.autoClear = false
    const scene = new Scene()
    // Narrow color bands, warm light and cool ink-side shadows. Unlike a
    // glossy PBR miniature, the existing real mesh reads like a manga sculpt.
    scene.add(new HemisphereLight(0xf1e4cd, 0x294639, 0.93))
    const key = new DirectionalLight(0xffdfb4, 1.52)
    key.position.set(3, 6, 5)
    scene.add(key)
    const rim = new DirectionalLight(0xa5ece4, 0.32)
    rim.position.set(-4, 3, -4)
    scene.add(rim)
    const gradient = new DataTexture(new Uint8Array([56, 105, 158, 220]), 4, 1, RedFormat)
    gradient.minFilter = gradient.magFilter = NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
    const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 50)
    camera.position.set(4.2, 3.4, 8)
    camera.lookAt(0, 1.14, 0)
    const shadowTex = shade()
    const shadowGeo = new PlaneGeometry(3.6, 1.5)
    const shadowMat = new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    const figures = new Map<string, Figurine>()
    const sources = new Map<string, Group>()
    const failed = new Set<string>()
    const loading = new Set<string>()
    const loader = new GLTFLoader()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let alive = true,
      raf = 0,
      previous = 0,
      lastWidth = 0,
      lastHeight = 0,
      renders = 0
    let signature = '',
      costlyFrames = 0,
      assetChanged = true,
      wasClashing = false,
      lastIdleTick = -2

    function clearSlots() {
      arena!.querySelectorAll('[data-model-rendered]').forEach((slot) => {
        slot.removeAttribute('data-model-rendered')
        slot.removeAttribute('data-rig')
        slot.removeAttribute('data-joint-angle')
      })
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
          const converted = new Map<MeshStandardMaterial, MeshToonMaterial | MeshBasicMaterial>()
          gltf.scene.traverse((obj) => {
            if (!(obj instanceof Mesh)) return
            const convert = (mat: MeshStandardMaterial) => {
              if (!(mat instanceof MeshStandardMaterial)) return mat
              let ink = converted.get(mat)
              if (!ink) {
                ink =
                  id === 'gear-cang'
                    ? new MeshBasicMaterial({
                        color: mat.color,
                        vertexColors: mat.vertexColors,
                        side: mat.side,
                        toneMapped: false,
                      })
                    : new MeshToonMaterial({
                        color: mat.color,
                        map: mat.map,
                        vertexColors: mat.vertexColors,
                        gradientMap: gradient,
                        toneMapped: false,
                        opacity: mat.opacity,
                        side: mat.side,
                        transparent: mat.transparent,
                      })
                converted.set(mat, ink)
                mat.dispose()
              }
              return ink
            }
            obj.material = Array.isArray(obj.material)
              ? obj.material.map(convert)
              : convert(obj.material)
          })
          const bounds = new Box3().setFromObject(gltf.scene)
          const center = bounds.getCenter(new Vector3())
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
    function remove(uid: string, f: Figurine) {
      f.slot.removeAttribute('data-model-rendered')
      f.slot.removeAttribute('data-rig')
      f.slot.removeAttribute('data-joint-angle')
      scene.remove(f.group, f.shadow)
      figures.delete(uid)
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
      if (document.hidden || (pausedRef.current && renders > 0)) return
      // On a known CPU-only renderer, keep the bot turn responsive instead of
      // blocking its short timers with new GL draws. Illustrated cards return
      // during that turn; the actual models settle again when it is yours.
      if (economical && aiRef.current) {
        if (surface!.dataset.state !== 'deferred') {
          clearSlots()
          surface!.dataset.state = 'deferred'
          signature = ''
          assetChanged = true
        }
        return
      }
      if (now - previous < (motion.matches || economical ? 90 : 34)) return
      previous = now
      const root = arena!.getBoundingClientRect()
      const w = Math.round(root.width),
        h = Math.round(root.height)
      if (w < 1 || h < 1) return
      const slots = [...arena!.querySelectorAll<HTMLElement>('[data-summon-model]')]
      const clash = motion.matches ? null : clashRef.current
      const age = clash ? Math.max(0, now - clash.at) : Infinity
      const fighting = !!clash && age < CLASH_MS
      const stillRising = !motion.matches && [...figures.values()].some((f) => now - f.entered < 1050)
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
      const idle =
        !motion.matches && !fighting && !stillRising && figures.size
          ? idleWindow(now, economical, figures.size)
          : { weight: 0, tick: -1 }
      // Cap idle to a modest 10 Hz; on software/packed boards a brief 4 Hz
      // breathing gesture is retained, then the canvas becomes static again.
      if (
        nextSignature === signature &&
        !assetChanged &&
        !stillRising &&
        !fighting &&
        !wasClashing &&
        lastIdleTick === idle.tick
      )
        return
      lastIdleTick = idle.tick
      signature = nextSignature
      assetChanged = false
      wasClashing = fighting
      if (w !== lastWidth || h !== lastHeight) {
        renderer.setSize(w, h, false)
        lastWidth = w
        lastHeight = h
      }
      const started = performance.now()
      const live = new Set<string>()
      for (const slot of slots) {
        const id = slot.dataset.summonModel!,
          uid = slot.dataset.summonUid!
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
          f = {
            group,
            shadow,
            entered: economical && slot.dataset.zone?.startsWith('unit-1-') ? now - 1050 : now,
            slot,
            zone: slot.dataset.zone!,
            model: id,
            joints: collectJoints(group),
          }
          figures.set(uid, f)
        }
        f.slot = slot
        f.zone = slot.dataset.zone!
        slot.dataset.modelRendered = 'true'
      }
      // An immediately defeated model still exists until contact. Its actual
      // lane remains clickable/vacant and the DOM never holds stale game state.
      for (const [uid, f] of figures) {
        if (!live.has(uid) && !(fighting && clash!.broken.has(f.zone))) remove(uid, f)
      }

      renderer.setScissorTest(false)
      renderer.clear(true, true, true)
      renderer.setScissorTest(true)
      const ordered = [...figures.entries()].sort(
        ([, a], [, b]) => (a.zone === clash?.source ? 1 : 0) - (b.zone === clash?.source ? 1 : 0),
      )
      let visible = 0
      for (const [uid, f] of ordered) {
        const current = live.has(uid)
        const host = current && f.slot.querySelector<HTMLElement>('.summon-stage')
        const hostRect = host ? host.getBoundingClientRect() : null
        const base = hostRect
          ? { x: hostRect.x, y: hostRect.y, width: hostRect.width, height: hostRect.height }
          : boundsOf(f.zone)
        if (!base) continue
        const attacking = fighting && f.zone === clash!.source
        const defending = fighting && f.zone === clash!.destination
        const broken = fighting && clash!.broken.has(f.zone)
        const pose = clashPose(age, clash?.cancelled)
        const react = reactionPose(age, !!broken)
        let x = base.x,
          y = base.y
        let cw = Math.round(base.width),
          ch = Math.round(base.height)
        let yaw = f.model === 'gear-cang' ? -0.32 : f.slot.classList.contains('defense') ? -0.2 : 0.05
        let tilt = 0,
          scale = 1
        if (attacking) {
          const origin = boundsOf(f.zone) ?? base
          const dest = boundsOf(clash!.destination)
          if (dest) {
            const dx = dest.x + dest.width / 2 - origin.x - origin.width / 2
            const dy = dest.y + dest.height / 2 - origin.y - origin.height / 2
            // Approach the real target, even diagonally; lift above the board
            // so cards/lanes remain visibly in place underneath the leap.
            cw = Math.round(base.width * 1.12)
            ch = Math.round(base.height * 1.08)
            x = origin.x + (origin.width - cw) / 2 + dx * pose.distance
            y =
              origin.y +
              (origin.height - ch) / 2 +
              dy * pose.distance -
              base.height * pose.lift * (f.model === 'gear-cang' ? 0.38 : 1)
            const direction = Math.atan2(-dy * 0.95, dx)
            yaw = direction * Math.min(1, pose.distance * 4 + 0.36)
            tilt = -pose.lean
            scale = pose.scale * (broken ? react.scale : 1)
          }
        } else if (defending) {
          const origin = boundsOf(clash!.source)
          const dx = origin ? base.x - origin.x : 0
          const dy = origin ? base.y - origin.y : 1
          const len = Math.max(1, Math.hypot(dx, dy))
          x += (dx / len) * react.recoil * base.width * 0.15
          y += (dy / len) * react.recoil * base.height * 0.15
          scale = react.scale
          tilt =
            react.recoil * 0.12 -
            (broken ? (Math.max(0, age - CONTACT_MS) / (CLASH_MS - CONTACT_MS)) * 0.43 : 0)
          if (f.model === 'gear-cang') yaw -= react.recoil * 0.35
        } else if (broken) {
          scale = react.scale
        }
        if (cw < 12 || ch < 12 || scale < 0.04) continue
        const left = Math.round(x - root.left),
          bottom = Math.round(root.bottom - y - ch)
        const clipX = Math.max(0, left),
          clipY = Math.max(0, bottom)
        const clipW = Math.min(w, left + cw) - clipX,
          clipH = Math.min(h, bottom + ch) - clipY
        if (clipW < 8 || clipH < 8) continue
        for (const other of figures.values()) other.group.visible = other.shadow.visible = other === f
        const born = motion.matches || attacking || defending ? 1 : Math.min(1, (now - f.entered) / 1050)
        const ease = 1 - (1 - born) ** 3
        const lift = Math.sin(Math.PI * born) ** 1.4
        const mode: RigMode = motion.matches
          ? 'static'
          : attacking
            ? 'attack'
            : defending || broken
              ? 'recoil'
              : born < 1
                ? 'summon'
                : idle.weight > 0
                  ? 'idle'
                  : 'static'
        const progress =
          mode === 'summon'
            ? born
            : mode === 'attack'
              ? age / CLASH_MS
              : mode === 'recoil'
                ? Math.max(0, age - CONTACT_MS) / (CLASH_MS - CONTACT_MS)
                : 0
        applyRig(f, mode, now / 1000, progress, idle.weight, Number(uid))
        // Inspectable playback state; never read by the rule engine.
        if (f.joints.size) {
          f.slot.dataset.rig = mode
          const detail = [...f.joints.entries()].find(
            ([name]) => name === 'fox_tail' || name === 'crab_finger_l_a',
          )?.[1]
          if (detail) f.slot.dataset.jointAngle = detail.node.quaternion.y.toFixed(4)
        }
        f.group.scale.setScalar(scale * (0.15 + 0.85 * ease + 0.035 * lift))
        f.group.position.set(0, 0.03 - 0.63 * (1 - ease) + 0.12 * lift, 0)
        f.group.rotation.set(0, yaw - 0.72 * (1 - ease), tilt)
        f.shadow.scale.setScalar(Math.max(0.1, scale * (attacking ? 0.75 : 1)))
        camera.top = 1.24
        camera.bottom = -1.24
        const right = 1.24 * (cw / ch)
        camera.left = -right
        camera.right = right
        camera.zoom = Math.min(1, right / 1.74)
        camera.updateProjectionMatrix()
        renderer.setViewport(left, bottom, cw, ch)
        renderer.setScissor(clipX, clipY, clipW, clipH)
        renderer.clear(false, true, false)
        renderer.render(scene, camera)
        renders++
        visible++
        if (defending)
          surface!.dataset.clashDefender =
            broken && react.scale < 1 ? 'defeated' : react.recoil ? 'recoil' : 'ready'
        if (attacking) {
          surface!.dataset.clash = pose.contact ? 'contact' : 'charge'
          surface!.dataset.clashX = String(Math.round(x + cw / 2))
          surface!.dataset.clashY = String(Math.round(y + ch / 2))
        }
      }
      if (clash && age >= CONTACT_MS && !clash.contactSent) {
        clash.contactSent = true
        surface!.dataset.contactFired = 'true'
        contactRef.current(clash.revision)
      }
      if (!fighting) {
        surface!.removeAttribute('data-clash')
        surface!.removeAttribute('data-clash-x')
        surface!.removeAttribute('data-clash-y')
        surface!.removeAttribute('data-clash-defender')
        if (clashRef.current === clash) clashRef.current = null
      }
      surface!.dataset.state = visible
        ? 'ready'
        : failed.size && !renders
          ? 'fallback'
          : renders
            ? 'ready'
            : 'loading'
      if (!economical && performance.now() - started > 40 && ++costlyFrames >= 3) {
        economical = true
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.85))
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
      for (const source of sources.values())
        source.traverse((obj) => {
          if (!(obj instanceof Mesh)) return
          obj.geometry.dispose()
          for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) mat.dispose()
        })
      shadowGeo.dispose()
      shadowMat.dispose()
      shadowTex.dispose()
      gradient.dispose()
      renderer.dispose()
      surface.removeAttribute('data-contact-fired')
      surface.dataset.state = 'idle'
    }
  }, [active])
  return <canvas ref={canvas} className="summon-canvas" aria-hidden="true" data-state="idle" />
}
