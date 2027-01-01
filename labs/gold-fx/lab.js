/* global document, window, Image, performance, requestAnimationFrame, cancelAnimationFrame, MediaRecorder, MediaStream, Blob, URL, setTimeout, console */
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import foxURL from '../../src/assets/wild-ly.glb'
import crabURL from '../../src/assets/gear-cang.glb'
import foxArt from './media/fox-tile.webp'
import crabArt from './media/crab-tile.webp'
import { DuelFX, clamp, smooth, easeOut, random, CONTACT, HOLD, BREAK, END } from './fx.js'
import { LabAudio } from './audio.js'

async function bootstrap() {
  const $ = (id) => document.getElementById(id)
  const canvas = $('stage'),
    seek = $('seek'),
    playButton = $('play'),
    vfx = $('vfx'),
    sfx = $('sfx'),
    broken = $('break'),
    speedControl = $('speed')
  const WIDTH = 1280,
    HEIGHT = 720
  const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
  const source = vec(-3.15, 0.08, 1.22),
    dest = vec(2.55, 0.08, -1.18),
    dir = dest.clone().sub(source).setY(0).normalize()
  const contact = dest
      .clone()
      .addScaledVector(dir, -1.04)
      .add(vec(0, 0.84, 0)),
    foxContact = contact.clone().addScaledVector(dir, -1.1).setY(0.18)
  const faceAngle = -Math.atan2(dir.z, dir.x)
  const bodyTime = (t) => (t < CONTACT ? t : CONTACT + Math.max(0, t - CONTACT - HOLD))
  const h = (a, b, t) => smooth(a, b, t)
  function foxPath(real) {
    const t = bodyTime(real),
      p = source.clone()
    if (t < 0.82) {
      p.addScaledVector(dir, -0.34 * h(0.49, 0.79, t))
      p.y -= 0.045 * h(0.51, 0.79, t)
    } else if (t <= CONTACT) {
      const q = clamp((t - 0.82) / (CONTACT - 0.82)),
        acc = q * q * (2.55 - 1.55 * q)
      p.copy(source).addScaledVector(dir, -0.34).lerp(foxContact, acc)
      p.y += 0.43 * Math.sin(q * Math.PI)
    } else if (t < 1.39) {
      const q = clamp((t - CONTACT) / 0.285)
      p.copy(foxContact).addScaledVector(dir, -0.25 * easeOut(q))
      p.y = 0.11 + 0.15 * Math.sin(q * Math.PI)
    } else {
      const q = h(1.39, 2.19, t)
      p.copy(foxContact).addScaledVector(dir, -0.25).lerp(source, q)
      p.y += 0.2 * Math.sin(Math.PI * q)
    }
    return p
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  renderer.setSize(WIDTH, HEIGHT, false)
  renderer.setPixelRatio(1)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.91
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x071517)
  scene.fog = new T.FogExp2(0x071517, 0.014)
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pmrem.fromScene(room, 0.06)
  scene.environment = env.texture
  scene.environmentIntensity = 0.53
  room.dispose()
  const camera = new T.PerspectiveCamera(36, WIDTH / HEIGHT, 0.1, 100)
  const cameraBase = vec(0.12, 7.05, 10.85),
    lookBase = vec(0, -0.5, -0.2)
  const key = new T.DirectionalLight(0xffd4a0, 2.65)
  key.position.set(-4, 7, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 0.2, far: 25 })
  key.shadow.normalBias = 0.035
  key.shadow.bias = -0.0002
  key.shadow.radius = 3
  scene.add(key)
  const rim = new T.DirectionalLight(0x80d3db, 1.6)
  rim.position.set(4, 5, -5)
  scene.add(rim)
  const fill = new T.HemisphereLight(0xb6d7d1, 0x192228, 0.38)
  scene.add(fill)

  function boardTexture() {
    const cw = 2048,
      ch = 1400,
      cv = document.createElement('canvas')
    cv.width = cw
    cv.height = ch
    const c = cv.getContext('2d'),
      r = random(5501)
    const g = c.createRadialGradient(cw / 2, ch / 2, 40, cw / 2, ch / 2, cw * 0.7)
    g.addColorStop(0, '#203f37')
    g.addColorStop(0.6, '#162d2b')
    g.addColorStop(1, '#0c2221')
    c.fillStyle = g
    c.fillRect(0, 0, cw, ch)
    const im = c.getImageData(0, 0, cw, ch)
    for (let i = 0; i < im.data.length; i += 4) {
      const n = (r() - 0.5) * 13
      im.data[i] = clamp(im.data[i] + n, 0, 255)
      im.data[i + 1] = clamp(im.data[i + 1] + n, 0, 255)
      im.data[i + 2] = clamp(im.data[i + 2] + n, 0, 255)
    }
    c.putImageData(im, 0, 0)
    c.lineWidth = 3
    c.strokeStyle = '#97886b7d'
    c.strokeRect(44, 44, cw - 88, ch - 88)
    c.lineWidth = 1.5
    c.strokeStyle = '#bda77933'
    c.strokeRect(60, 60, cw - 120, ch - 120)
    const laneW = (cw - 220) / 5,
      cellH = 500
    for (let k = 0; k < 5; k++) {
      for (let row = 0; row < 2; row++) {
        const x = 110 + k * laneW + 12,
          y = row === 0 ? 115 : ch - 115 - cellH
        c.fillStyle = (k === 1 && row === 1) || (k === 3 && row === 0) ? '#31544866' : '#06171a66'
        c.fillRect(x, y, laneW - 24, cellH)
        c.strokeStyle = '#78918442'
        c.lineWidth = 2
        c.strokeRect(x, y, laneW - 24, cellH)
        c.strokeStyle = '#c6c29b45'
        c.lineWidth = 3
        for (const [dx, dy, sx, sy] of [
          [0, 0, 1, 1],
          [laneW - 24, 0, -1, 1],
          [0, cellH, 1, -1],
          [laneW - 24, cellH, -1, -1],
        ]) {
          c.beginPath()
          c.moveTo(x + dx, y + dy + sy * 36)
          c.lineTo(x + dx, y + dy)
          c.lineTo(x + dx + sx * 36, y + dy)
          c.stroke()
        }
        c.font = '23px Georgia'
        c.fillStyle = '#9bb3a15e'
        c.fillText(String(k + 1).padStart(2, '0'), x + 12, y + cellH - 15)
      }
    }
    c.strokeStyle = '#c5ae7655'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(76, ch / 2 - 17)
    c.lineTo(cw - 76, ch / 2 - 17)
    c.moveTo(76, ch / 2 + 17)
    c.lineTo(cw - 76, ch / 2 + 17)
    c.stroke()
    c.fillStyle = '#ccb48534'
    for (let k = 0; k < 5; k++) {
      const x = 110 + (k + 0.5) * laneW
      c.beginPath()
      c.moveTo(x, ch / 2 - 10)
      c.lineTo(x + 13, ch / 2)
      c.lineTo(x, ch / 2 + 10)
      c.lineTo(x - 13, ch / 2)
      c.closePath()
      c.fill()
    }
    const tex = new T.CanvasTexture(cv)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  const base = new T.Mesh(
    new T.BoxGeometry(12.55, 0.34, 8.9),
    new T.MeshStandardMaterial({ color: 0x241b17, roughness: 0.57, metalness: 0.1 }),
  )
  base.position.y = -0.23
  base.castShadow = true
  base.receiveShadow = true
  scene.add(base)
  const deckTop = new T.Mesh(
    new T.PlaneGeometry(12.34, 8.67),
    new T.MeshStandardMaterial({ map: boardTexture(), roughness: 0.83, metalness: 0.04 }),
  )
  deckTop.rotation.x = -Math.PI / 2
  deckTop.position.y = -0.049
  deckTop.receiveShadow = true
  scene.add(deckTop)
  const stageFloor = new T.Mesh(
    new T.PlaneGeometry(50, 50),
    new T.MeshBasicMaterial({ color: 0x091415 }),
  )
  stageFloor.rotation.x = -Math.PI / 2
  stageFloor.position.y = -0.42
  stageFloor.receiveShadow = true
  scene.add(stageFloor)
  function trimRail(x, z, w, d) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, 0.07, d),
      new T.MeshStandardMaterial({ color: 0x645134, roughness: 0.37, metalness: 0.55 }),
    )
    mesh.position.set(x, -0.03, z)
    scene.add(mesh)
  }
  trimRail(0, -4.38, 12.45, 0.065)
  trimRail(0, 4.38, 12.45, 0.065)
  trimRail(-6.22, 0, 0.065, 8.77)
  trimRail(6.22, 0, 0.065, 8.77)
  function img(url) {
    return new Promise((resolve, reject) => {
      const im = new Image()
      im.onload = () => resolve(im)
      im.onerror = reject
      im.src = url
    })
  }
  async function cardArt(url, name, stats, accent) {
    const im = await img(url),
      cv = document.createElement('canvas')
    cv.width = 384
    cv.height = 536
    const c = cv.getContext('2d')
    c.fillStyle = '#101c1d'
    c.fillRect(0, 0, 384, 536)
    c.strokeStyle = accent
    c.lineWidth = 8
    c.strokeRect(4, 4, 376, 528)
    c.drawImage(im, 0, 0, im.width, im.height, 12, 12, 360, 358)
    c.fillStyle = '#d8c9a1'
    c.fillRect(12, 370, 360, 82)
    c.fillStyle = '#253732'
    c.font = 'bold 26px Georgia'
    c.textAlign = 'center'
    const words = name.split(' '),
      line = []
    let current = ''
    for (const word of words) {
      const joined = (current + ' ' + word).trim()
      if (c.measureText(joined).width > 335 && current) {
        line.push(current)
        current = word
      } else current = joined
    }
    line.push(current)
    line.forEach((s, i) => c.fillText(s, 192, 407 + 28 * i))
    c.fillStyle = '#16332d'
    c.fillRect(12, 452, 360, 70)
    c.fillStyle = '#e8dcc0'
    c.font = 'bold 28px system-ui'
    c.fillText(stats, 192, 496)
    const tex = new T.CanvasTexture(cv)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  const cardFox = new T.Mesh(
    new T.PlaneGeometry(1.66, 2.32),
    new T.MeshStandardMaterial({
      map: await cardArt(foxArt, 'Hồ Ly Chuông Ngọc', '1400 · 1400', '#779a6b'),
      roughness: 0.6,
      metalness: 0,
      transparent: true,
    }),
  )
  cardFox.rotation.x = -Math.PI / 2
  cardFox.position.copy(source).setY(0.012)
  cardFox.receiveShadow = true
  scene.add(cardFox)
  const cardCrab = new T.Mesh(
    new T.PlaneGeometry(1.66, 2.32),
    new T.MeshStandardMaterial({
      map: await cardArt(crabArt, 'Càng Kẹp Đồng', '1350 · 950', '#b18a57'),
      roughness: 0.6,
      metalness: 0,
      transparent: true,
    }),
  )
  cardCrab.rotation.x = -Math.PI / 2
  cardCrab.position.copy(dest).setY(0.012)
  cardCrab.receiveShadow = true
  scene.add(cardCrab)
  function shadowTexture() {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const c = cv.getContext('2d'),
      g = c.createRadialGradient(64, 64, 10, 64, 64, 62)
    g.addColorStop(0, 'rgba(0,0,0,.65)')
    g.addColorStop(0.45, 'rgba(0,0,0,.32)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(cv)
  }
  const shadowMap = shadowTexture()
  function shadow() {
    const sh = new T.Mesh(
      new T.PlaneGeometry(3.1, 2.1),
      new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.64 }),
    )
    sh.rotation.x = -Math.PI / 2
    sh.position.y = 0.037
    scene.add(sh)
    return sh
  }
  const foxShadow = shadow(),
    crabShadow = shadow()
  const loader = new GLTFLoader()
  function dissolveMaterial(mat, uniform) {
    mat.onBeforeCompile = (s) => {
      s.uniforms.breakAmount = uniform
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 shellPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nshellPos=position;')
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
  varying vec3 shellPos;uniform float breakAmount;
  float hash31(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `,
        )
        .replace(
          '#include <dithering_fragment>',
          `float n=n3(shellPos*8.)*.70+n3(shellPos*21.)*.30;if(breakAmount>.005){if(n<breakAmount)discard;float border=1.-smoothstep(breakAmount,breakAmount+.055,n);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.95,.44,.10),border*.62);}\n#include <dithering_fragment>`,
        )
    }
    mat.customProgramCacheKey = () => 'gold-shell-dissolve-v1'
  }
  async function creature(url, kind, origin) {
    const gltf = await loader.loadAsync(url),
      model = gltf.scene
    model.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(model),
      size = box.getSize(vec()),
      mid = box.getCenter(vec()),
      root = new T.Group(),
      pivot = new T.Group()
    root.add(pivot)
    pivot.add(model)
    model.position.sub(mid)
    model.position.y += size.y / 2
    const scale = kind === 'fox' ? 2.77 / Math.max(size.x, size.z) : 2.64 / Math.max(size.x, size.z)
    pivot.scale.setScalar(scale)
    const joints = new Map(),
      uniform = { value: 0 }
    model.traverse((node) => {
      if (node.name.startsWith(kind + '_') && !node.name.endsWith('_mesh'))
        joints.set(node.name, {
          node,
          p: node.position.clone(),
          q: node.quaternion.clone(),
          s: node.scale.clone(),
        })
      if (!(node instanceof T.Mesh)) return
      node.castShadow = node.receiveShadow = true
      const color = node.geometry.attributes.color
      if (color) {
        const g = node.geometry.clone()
        const col = g.attributes.color,
          c = new T.Color()
        for (let i = 0; i < col.count; i++) {
          c.setRGB(col.getX(i), col.getY(i), col.getZ(i))
          const lum = 0.25 * c.r + 0.55 * c.g + 0.2 * c.b
          if (kind === 'crab') {
            if (c.b > c.r * 1.12 && c.g > c.r * 1.12) {
              c.setRGB(c.r * 0.52, c.g * 0.88, c.b * 0.89)
            } else if (lum > 0.26 && c.r > c.g * 1.14) {
              c.setRGB(0.2 + lum * 0.53, 0.12 + lum * 0.32, 0.055 + lum * 0.16)
            } else c.multiplyScalar(0.74)
          } else {
            if (c.r > c.g * 1.3) c.setRGB(c.r * 0.66, c.g * 0.44, c.b * 0.4)
            else c.multiplyScalar(0.9)
          }
          col.setXYZ(i, c.r, c.g, c.b)
        }
        col.needsUpdate = true
        node.geometry = g
      }
      const mat = new T.MeshPhysicalMaterial({
        color: 0xffffff,
        vertexColors: !!color,
        roughness: kind === 'crab' ? 0.32 : 0.59,
        metalness: kind === 'crab' ? 0.74 : 0.06,
        clearcoat: kind === 'crab' ? 0.4 : 0.13,
        clearcoatRoughness: 0.37,
        envMapIntensity: kind === 'crab' ? 1.03 : 0.44,
      })
      if (kind === 'crab') dissolveMaterial(mat, uniform)
      node.material = mat
    })
    root.position.copy(origin)
    root.rotation.y = kind === 'fox' ? faceAngle : faceAngle + Math.PI
    scene.add(root)
    return { root, pivot, joints, uniform }
  }
  const [fox, crab] = await Promise.all([
    creature(foxURL, 'fox', source),
    creature(crabURL, 'crab', dest),
  ])
  const rot = new T.Euler(),
    qq = new T.Quaternion()
  function joint(fig, name, rx = 0, ry = 0, rz = 0, dx = 0, dy = 0, dz = 0) {
    const j = fig.joints.get(name)
    if (!j) return
    j.node.quaternion.copy(j.q).multiply(qq.setFromEuler(rot.set(rx, ry, rz)))
    j.node.position.copy(j.p).add(vec(dx, dy, dz))
    j.node.scale.copy(j.s)
  }
  const fx = new DuelFX(scene, source, dest, contact, foxPath, dir)
  const composer = new EffectComposer(renderer)
  composer.setSize(WIDTH, HEIGHT)
  composer.addPass(new RenderPass(scene, camera))
  const distortion = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      impact: { value: new T.Vector2(0.5, 0.5) },
      amount: { value: 0 },
      progress: { value: 0 },
    },
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 impact;uniform float amount,progress;varying vec2 st;
 void main(){vec2 d=st-impact;d.x*=1.77778;float r=length(d);vec2 n=d/max(r,.00001);n.x/=1.77778;float wave=exp(-pow((r-(.025+progress*.145))/.036,2.));vec2 uv=st+n*wave*amount;vec3 c=texture2D(tDiffuse,uv).rgb;gl_FragColor=vec4(c,1.);}`,
  })
  composer.addPass(distortion)
  composer.addPass(new OutputPass())
  const audio = new LabAudio()
  let current = 0,
    playing = false,
    startClock = 0,
    startTime = 0,
    raf = 0,
    recording = false,
    showFX = true,
    showBroken = true,
    showAudio = true,
    selectedSpeed = 1
  function label(t) {
    if (t < 0.47) return 'Giữ thế'
    if (t < 0.82) return 'Lấy đà · siết trọng tâm'
    if (t < CONTACT) return 'Lao · vệt theo quỹ đạo'
    if (t < CONTACT + HOLD) return 'Tiếp xúc · giữ khung 74ms'
    if (t < BREAK) return 'Phản chấn · khớp càng'
    if (showBroken && t < 2.08) return 'Vỡ giáp · mảnh và tan rã'
    if (t < 2.35) return 'Lùi về · trọng lượng'
    return 'Hồi vị'
  }
  function renderAt(t, updateUI = true) {
    current = clamp(t, 0, END)
    t = current
    const b = bodyTime(t),
      anticipate = h(0.43, 0.79, b) * (1 - h(0.82, 0.89, b)),
      dash = h(0.82, 0.92, b) * (1 - h(1.06, 1.14, b)),
      follow = h(1.11, 1.24, b) * (1 - h(1.26, 1.42, b)),
      settle = h(1.54, 2.25, b),
      idle = 1 - h(0.44, 0.68, b) + h(2.3, 2.7, b)
    fox.root.position.copy(foxPath(t))
    fox.root.rotation.set(0, faceAngle, 0)
    fox.pivot.rotation.z = -0.13 * anticipate + 0.1 * dash - 0.095 * follow
    fox.pivot.scale.y =
      fox.pivot.scale.x * (1 - 0.17 * anticipate + 0.07 * dash + 0.018 * Math.sin(b * 4.4) * idle)
    joint(fox, 'fox_body', 0, 0, -0.1 * anticipate + 0.02 * dash)
    joint(
      fox,
      'fox_tail',
      0,
      0.16 * Math.sin(b * 2.3) * idle + 0.33 * anticipate - 0.4 * dash,
      -0.22 * anticipate + 0.19 * follow,
    )
    joint(
      fox,
      'fox_bell',
      0,
      0,
      -0.19 * anticipate + 0.62 * dash - 0.28 * follow + 0.08 * Math.sin(b * 8) * idle,
    )
    joint(fox, 'fox_ear_l', -0.08 * anticipate, 0, 0.24 * anticipate - 0.19 * dash)
    joint(fox, 'fox_ear_r', 0.1 * anticipate, 0, 0.2 * anticipate - 0.15 * dash)
    for (let i = 0; i < 4; i++) {
      const f = i < 2 ? -1 : 1,
        m = i % 2 === 0 ? 1 : -1
      joint(
        fox,
        'fox_leg_' + i,
        0.055 * m * Math.sin(b * 5) * idle,
        0,
        f * (0.41 * anticipate - 0.64 * dash + 0.26 * follow) +
          0.13 * m * Math.sin(b * 13) * (1 - settle) * h(1.45, 1.73, b),
        i < 2 ? 0.13 * dash : 0,
        i < 2 ? 0.08 * dash : 0,
        0,
      )
    }
    const age = Math.max(0, b - CONTACT),
      spring = t >= CONTACT + HOLD ? Math.exp(-age * 7.2) * Math.sin(age * 18) * 0.43 : 0
    const recoil = t >= CONTACT + HOLD ? easeOut(age / 0.14) * Math.exp(-age * 4.4) * 0.55 : 0
    crab.root.position.copy(dest).addScaledVector(dir, recoil + spring)
    crab.root.rotation.set(
      0.09 * spring,
      faceAngle + Math.PI + spring * 0.25,
      -recoil * 0.4 + spring * 0.26,
    )
    const arrive = h(0.65, 0.95, b) * (1 - h(CONTACT, CONTACT + 0.15, b)),
      bodyBend = 0.04 * arrive
    joint(crab, 'crab_body', 0, 0, bodyBend - spring * 0.16)
    for (const [s, sign] of [
      ['l', -1],
      ['r', 1],
    ]) {
      const scatter = showBroken ? h(BREAK, 2.08, t) : 0,
        spin = scatter * sign
      joint(
        crab,
        'crab_legs_' + s,
        0.09 * Math.sin(b * 3.0 + sign) * 0.5 + recoil * 0.2,
        0,
        sign * 0.1 * scatter,
        -0.42 * scatter,
        0.29 * scatter,
        sign * 0.82 * scatter,
      )
      joint(
        crab,
        'crab_arm_' + s,
        0,
        sign * (0.12 * arrive + 0.28 * recoil + 0.6 * scatter),
        -0.2 * arrive + 0.4 * recoil + 0.7 * spin,
        0.35 * scatter,
        0.29 * scatter,
        sign * 0.82 * scatter,
      )
      const pinch = 0.13 + 0.14 * arrive + 0.28 * recoil + 0.32 * scatter
      joint(crab, 'crab_finger_' + s + '_a', 0, pinch)
      joint(crab, 'crab_finger_' + s + '_b', 0, -pinch)
    }
    const decay = showBroken ? h(1.8, 2.25, t) : 0
    crab.uniform.value = decay
    crab.root.visible = decay < 0.999
    crab.root.position.y = dest.y + recoil * 0.22 - 0.12 * decay
    cardCrab.material.opacity = 1 - h(1.95, 2.37, t) * Number(showBroken)
    cardCrab.visible = cardCrab.material.opacity > 0.01
    foxShadow.position.set(fox.root.position.x, 0.037, fox.root.position.z)
    foxShadow.material.opacity = 0.64 - 0.25 * clamp(fox.root.position.y - 0.08)
    crabShadow.position.set(crab.root.position.x, 0.037, crab.root.position.z)
    crabShadow.material.opacity = 0.66 * (1 - decay)
    fx.update(t, showFX, showBroken)
    // A restrained push and short spring camera recoil, deterministic under scrub.
    const push = 0.145 * h(0.48, 0.98, t) * (1 - h(1.36, 2.3, t)),
      hitAge = t - CONTACT,
      shake = showFX && hitAge >= 0 ? Math.exp(-hitAge * 18) * Math.sin(hitAge * 73) : 0
    camera.position
      .copy(cameraBase)
      .multiplyScalar(1 - push)
      .add(vec(shake * 0.07, shake * 0.04, 0))
    camera.lookAt(
      lookBase.clone().add(vec(shake * 0.028 + push * contact.x * 0.35, push * 0.5, -push * 0.4)),
    )
    if (showFX && hitAge >= 0 && hitAge < 0.26) {
      const uv = contact.clone().project(camera)
      distortion.uniforms.impact.value.set(uv.x * 0.5 + 0.5, uv.y * 0.5 + 0.5)
      distortion.uniforms.amount.value = 0.014 * Math.exp(-hitAge * 7)
      distortion.uniforms.progress.value = hitAge / 0.26
      composer.render()
    } else renderer.render(scene, camera)
    if (updateUI) {
      seek.value = String(t)
      $('read').textContent =
        t.toFixed(3).replace('.', ',') + ' s / ' + END.toFixed(3).replace('.', ',') + ' s'
      $('cue').textContent = label(t)
      $('lp').textContent = t >= CONTACT ? '3950' : '4000'
      $('delta').style.opacity = t >= CONTACT && t < CONTACT + 0.65 ? '1' : '0'
    }
  }
  function tick(now) {
    if (!playing) return
    const t = startTime + (now - startClock) * 0.001 * selectedSpeed
    renderAt(t)
    if (t >= END) {
      playing = false
      playButton.textContent = 'Phát lại'
      return
    }
    raf = requestAnimationFrame(tick)
  }
  function pause() {
    playing = false
    cancelAnimationFrame(raf)
    audio.stop()
    playButton.textContent = current >= END ? 'Phát lại' : 'Tiếp tục'
  }
  async function play() {
    if (playing) {
      pause()
      return
    }
    if (current >= END - 0.01) renderAt(0)
    await audio.init()
    startTime = current
    startClock = performance.now() + 35
    playing = true
    playButton.textContent = 'Tạm dừng'
    audio.schedule({
      time: current,
      speed: selectedSpeed,
      enabled: showAudio,
      broken: showBroken,
      at: audio.ctx.currentTime + 0.035,
    })
    raf = requestAnimationFrame(tick)
  }
  function syncFlags() {
    showFX = vfx.checked
    showBroken = broken.checked
    showAudio = sfx.checked
    selectedSpeed = Number(speedControl.value)
    if (playing) {
      pause()
    }
    renderAt(current)
  }
  playButton.onclick = play
  seek.oninput = () => {
    pause()
    renderAt(Number(seek.value))
  }
  $('reset').onclick = () => {
    pause()
    renderAt(0)
  }
  for (const el of [vfx, sfx, broken, speedControl]) el.onchange = syncFlags
  $('rec').onclick = async () => {
    if (recording) return
    if (!canvas.captureStream || !window.MediaRecorder) {
      $('error').style.display = 'block'
      $('error').textContent = 'Trình duyệt không hỗ trợ quay. Vẫn có thể phát và tua.'
      return
    }
    recording = true
    $('rec').textContent = 'Đang quay'
    $('rec').disabled = true
    pause()
    renderAt(0)
    await audio.init()
    const stream = new MediaStream([
      ...canvas.captureStream(30).getVideoTracks(),
      ...audio.dest.stream.getAudioTracks(),
    ])
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4'].find((x) =>
      MediaRecorder.isTypeSupported(x),
    )
    const chunks = []
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6500000 })
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))
      a.download = 'Gold-FX-Lab.' + (rec.mimeType.includes('mp4') ? 'mp4' : 'webm')
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 20000)
      $('rec').textContent = 'Quay có âm'
      $('rec').disabled = false
      recording = false
      stream.getVideoTracks().forEach((t) => t.stop())
    }
    rec.start()
    selectedSpeed = 1
    speedControl.value = '1'
    await play()
    setTimeout(
      () => {
        pause()
        rec.stop()
      },
      (END + 0.19) * 1000,
    )
  }
  window.lab = {
    setTime: (t) => {
      pause()
      renderAt(t)
    },
    setFlags: (f = true, a = true, d = true) => {
      vfx.checked = f
      sfx.checked = a
      broken.checked = d
      syncFlags()
    },
    renderAt,
    recordAudioOnly: () => audio.recordAudioOnly(showBroken),
    ready: true,
    contact: CONTACT,
    clipDuration: END,
  }
  renderAt(0)
  $('status').innerHTML = 'Mô hình và shader đã nạp<br>Vertical slice · không tích hợp luật'
  playButton.disabled = $('reset').disabled = $('rec').disabled = false
}
bootstrap().catch((error) => {
  console.error(error)
  document.getElementById('error').style.display = 'block'
  document.getElementById('error').textContent = 'Không thể nạp lab: ' + error.message
})
