/* global document */
import * as T from 'three'
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const smooth = (a, b, x) => {
  const q = clamp((x - a) / (b - a))
  return q * q * (3 - 2 * q)
}
export const easeOut = (x) => 1 - (1 - clamp(x)) ** 3
export const CONTACT = 1.105,
  HOLD = 0.074,
  BREAK = 1.59,
  END = 3.1
export function random(seed = 18) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

function ribbonMaterial(color, fringe, layer) {
  return new T.ShaderMaterial({
    uniforms: {
      ink: { value: new T.Color(color) },
      edge: { value: new T.Color(fringe) },
      opacity: { value: 0 },
      phase: { value: 0 },
      layer: { value: layer },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
  uniform vec3 ink,edge;uniform float opacity,phase,layer;varying vec2 vUv;
  float hash(float x){ return fract(sin(x*127.1)*43758.5453); }
  void main(){
   float x=vUv.x,y=vUv.y;
   float wav=.027*sin(x*15.+layer*4.+phase*9.);
   float across=abs(y-.5-wav)*2.;
   float grain=sin(x*47.+phase*11.+layer*7.)*.045+sin(x*127.-phase*17.)*.026;
   float envelope=pow(max(0.,sin(3.14159*x)),.48);
   float edgeMask=1.-smoothstep(.22,1.,across+grain);
   float core=exp(-pow(across/.31,2.));
   float fiber1=exp(-pow((y-.29-.025*sin(x*22.+phase*8.))/.025,2.));
   float fiber2=exp(-pow((y-.70-.038*sin(x*19.-phase*5.))/.035,2.));
   float teeth=.79+.21*sin(x*74.+y*13.+phase*17.);
   float field=envelope*(edgeMask*.40+core*.55+(fiber1+fiber2)*.19)*teeth;
   vec3 c=mix(edge,ink,clamp(core*.84+(fiber1+fiber2)*.48,0.,1.));
   gl_FragColor=vec4(c*(1.+core*.48),opacity*field);
  }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
  })
}
function strip(n, material) {
  const g = new T.BufferGeometry(),
    p = new Float32Array((n + 1) * 6),
    uv = new Float32Array((n + 1) * 4),
    idx = []
  for (let i = 0; i <= n; i++) {
    uv[i * 4] = uv[i * 4 + 2] = i / n
    uv[i * 4 + 1] = 0
    uv[i * 4 + 3] = 1
    if (i < n) {
      const j = 2 * i
      idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
    }
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(idx)
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return { mesh, n, p, material }
}
function writeStrip(s, fn) {
  for (let i = 0; i <= s.n; i++) {
    const [a, b] = fn(i / s.n)
    s.p.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6)
  }
  s.mesh.geometry.attributes.position.needsUpdate = true
}
function cloudTexture() {
  const w = 128,
    canvas = document.createElement('canvas')
  canvas.width = canvas.height = w
  const c = canvas.getContext('2d'),
    im = c.createImageData(w, w),
    rand = random(902)
  const bumps = Array.from({ length: 14 }, () => ({
    x: 0.19 + rand() * 0.62,
    y: 0.19 + rand() * 0.62,
    r: 0.14 + rand() * 0.3,
    a: 0.3 + rand() * 0.25,
  }))
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1),
        v = y / (w - 1)
      const rad = Math.hypot(u - 0.5, v - 0.5) * 2
      let d = 0
      for (const q of bumps) {
        let k = Math.max(0, 1 - Math.hypot(u - q.x, v - q.y) / q.r)
        d += k * k * q.a
      }
      const a = Math.min(1, d) * Math.pow(clamp(1 - rad), 0.8) * (0.8 + rand() * 0.2),
        i = (y * w + x) * 4
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255
      im.data[i + 3] = Math.round(a * 190)
    }
  c.putImageData(im, 0, 0)
  return new T.CanvasTexture(canvas)
}
function coreTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const c = cv.getContext('2d')
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 47)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.12, 'rgba(255,255,232,.98)')
  g.addColorStop(0.32, 'rgba(255,184,83,.61)')
  g.addColorStop(0.65, 'rgba(255,133,35,.12)')
  g.addColorStop(1, 'rgba(255,122,24,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(cv)
}
export class DuelFX {
  constructor(scene, source, dest, contact, path, forward) {
    this.scene = scene
    this.source = source.clone()
    this.dest = dest.clone()
    this.contact = contact.clone()
    this.path = path
    this.dir = forward.clone()
    this.side = vec(-forward.z, 0, forward.x)
    this.screenAcross = forward
      .clone()
      .cross(vec(0, 0.6, 0.8))
      .normalize()
    this.trails = [0, 1, 2].map((i) =>
      strip(48, ribbonMaterial(i === 1 ? 0xeaffd1 : 0x8ae8d3, i === 1 ? 0x4cb996 : 0x1e927c, i)),
    )
    this.trails.forEach((s) => scene.add(s.mesh))
    this.arc = strip(36, ribbonMaterial(0xfff8d2, 0xd97624, 5))
    scene.add(this.arc.mesh)
    this.arcInner = strip(28, ribbonMaterial(0xfffce9, 0x79cbbb, 6))
    scene.add(this.arcInner.mesh)
    this.flash = new T.Sprite(
      new T.SpriteMaterial({
        map: coreTexture(),
        color: 0xffdf9b,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    this.flash.position.copy(contact)
    this.flash.renderOrder = 7
    scene.add(this.flash)
    this.light = new T.PointLight(0xffc479, 0, 4.5, 2)
    this.light.position.copy(contact).add(vec(0, 0.2, 0))
    scene.add(this.light)
    this.wave = new T.Mesh(
      new T.PlaneGeometry(5.6, 5.6),
      new T.ShaderMaterial({
        uniforms: { progress: { value: 0 }, alpha: { value: 0 } },
        vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float progress,alpha;varying vec2 st;void main(){vec2 p=(st-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float wave=.14+progress*.79;float ridge=exp(-pow((r-wave)/(.025+.014*progress),2.));float broken=.58+.42*sin(a*13.+r*28.+progress*8.);float edge=exp(-pow((r-wave+.05)/.045,2.))*.21;gl_FragColor=vec4(.31,.72,.60,(ridge*broken+edge)*alpha);}`,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
    )
    this.wave.rotation.x = -Math.PI / 2
    this.wave.position.set(contact.x, 0.066, contact.z)
    this.wave.renderOrder = 1
    scene.add(this.wave)
    const r = random(301),
      angle = () => r() * Math.PI * 2
    this.sparks = Array.from({ length: 64 }, (_, i) => {
      const a = angle(),
        sp = 2.4 + r() * 5.6
      return {
        delay: r() * 0.055,
        life: 0.2 + r() * 0.46,
        v: vec(Math.cos(a) * sp + forward.x * 1.8, 1 + r() * 4.2, Math.sin(a) * sp + forward.z * 1.8),
        len: 0.16 + r() * 0.39,
        rad: 0.012 + r() * 0.022,
        seed: r(),
        warm: i % 4 !== 0,
      }
    })
    this.sparkMesh = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 5),
      new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      this.sparks.length,
    )
    this.sparkMesh.frustumCulled = false
    this.sparkMesh.renderOrder = 5
    scene.add(this.sparkMesh)
    this.chips = Array.from({ length: 31 }, (_, i) => {
      const a = angle(),
        sp = 0.7 + r() * 2.9
      return {
        delay: r() * 0.11,
        life: 0.65 + r() * 0.9,
        from: i < 14 ? 'hit' : 'break',
        v: vec(
          Math.cos(a) * sp + forward.x * 0.45,
          0.65 + r() * 2.5,
          Math.sin(a) * sp + forward.z * 0.45,
        ),
        size: 0.032 + r() * 0.093,
        rot: vec(r() * 9, r() * 9, r() * 9),
        seed: r(),
      }
    })
    const chipMaterial = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.8 })
    this.chipMesh = new T.InstancedMesh(
      new T.BoxGeometry(1.6, 0.28, 0.85),
      chipMaterial,
      this.chips.length,
    )
    this.chipMesh.frustumCulled = false
    this.chipMesh.castShadow = true
    scene.add(this.chipMesh)
    const cloud = cloudTexture()
    this.puffs = Array.from({ length: 20 }, (_, i) => {
      const a = angle(),
        speed = 0.35 + r() * 1.3,
        mat = new T.SpriteMaterial({
          map: cloud,
          color: i < 6 ? 0xa3aa78 : 0x9c8770,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      const s = new T.Sprite(mat)
      scene.add(s)
      s.renderOrder = 2
      return {
        s,
        delay: r() * 0.18,
        v: vec(Math.cos(a) * speed, r() * 0.38, Math.sin(a) * speed),
        radius: 0.28 + r() * 0.45,
        kind: i < 6 ? 'wind' : i < 14 ? 'hit' : 'break',
        life: 0.6 + r() * 0.7,
        rot: angle(),
      }
    })
    this.windMotes = Array.from({ length: 31 }, () => ({
      born: 0.84 + r() * 0.235,
      life: 0.18 + r() * 0.29,
      drift: vec((r() - 0.5) * 0.52, 0.16 + r() * 0.5, (r() - 0.5) * 0.72),
      length: 0.08 + r() * 0.25,
      radius: 0.006 + r() * 0.012,
      side: (r() - 0.5) * 0.55,
    }))
    this.windMesh = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 4),
      new T.MeshBasicMaterial({
        color: 0xb6ffcf,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      this.windMotes.length,
    )
    this.windMesh.frustumCulled = false
    this.windMesh.renderOrder = 4
    scene.add(this.windMesh)
    this.breakSparks = Array.from({ length: 24 }, () => {
      const a = angle()
      return {
        born: BREAK + r() * 0.15,
        life: 0.28 + r() * 0.55,
        v: vec(Math.cos(a) * (1 + r() * 2.8), 0.4 + r() * 2.6, Math.sin(a) * (1 + r() * 2.8)),
        len: 0.06 + r() * 0.22,
        size: 0.008 + r() * 0.014,
      }
    })
    this.breakMesh = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 4),
      new T.MeshBasicMaterial({
        color: 0xffbb6b,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      this.breakSparks.length,
    )
    this.breakMesh.frustumCulled = false
    this.breakMesh.renderOrder = 5
    scene.add(this.breakMesh)
    this.tmp = new T.Object3D()
    this.q = new T.Quaternion()
    this.up = vec(0, 1, 0)
    this.col = new T.Color()
  }
  hideAll() {
    this.trails.forEach((s) => (s.mesh.visible = false))
    this.arc.mesh.visible =
      this.arcInner.mesh.visible =
      this.flash.visible =
      this.wave.visible =
      this.sparkMesh.visible =
      this.chipMesh.visible =
        false
    this.light.intensity = 0
    this.windMesh.visible = this.breakMesh.visible = false
    this.puffs.forEach((x) => (x.s.visible = false))
  }
  update(t, enabled, broken) {
    if (!enabled) {
      this.hideAll()
      return
    }
    const hit = t - CONTACT,
      breakT = t - BREAK,
      trailStart = 0.824,
      trailEnd = 1.3
    for (let j = 0; j < this.trails.length; j++) {
      const s = this.trails[j],
        vis = t > trailStart && t < trailEnd
      s.mesh.visible = vis
      if (!vis) continue
      const f = smooth(trailStart, trailStart + 0.12, t) * (1 - smooth(CONTACT + 0.03, trailEnd, t)),
        lag = 0.26 + j * 0.028
      s.material.uniforms.opacity.value = f * (j === 1 ? 0.96 : 0.56)
      s.material.uniforms.phase.value = t
      writeStrip(s, (u) => {
        const sample = Math.max(trailStart, Math.min(CONTACT, t - u * lag)),
          p = this.path(sample)
            .clone()
            .addScaledVector(this.dir, -0.64 - j * 0.13)
        p.addScaledVector(this.side, (j - 1) * 0.21 + Math.sin(u * 5.7 + j) * 0.11)
        p.y += 0.52 + Math.sin(u * Math.PI) * (0.34 + j * 0.15)
        const spread =
          (j === 1 ? 0.39 : 0.14) * Math.sin(Math.PI * u) ** 0.43 * (1 + 0.11 * Math.sin(u * 12))
        const across = this.screenAcross.clone().multiplyScalar(spread)
        return [p.clone().sub(across), p.clone().add(across)]
      })
    }
    for (const [k, s] of [this.arc, this.arcInner].entries()) {
      const life = k ? 0.19 : 0.24,
        active = hit >= 0 && hit < life
      s.mesh.visible = active
      if (active) {
        const age = hit / life
        s.material.uniforms.opacity.value = Math.pow(1 - age, 1.13) * (1.0 - k * 0.16)
        s.material.uniforms.phase.value = age * 2
        writeStrip(s, (u) => {
          const theta = -1.02 + u * 2.16 + age * 0.22,
            rad = (0.78 + easeOut(age) * 0.83) * (k ? 0.69 : 1)
          const p = this.contact
            .clone()
            .addScaledVector(this.side, Math.sin(theta) * rad)
            .addScaledVector(this.dir, Math.cos(theta) * rad * 0.34 - 0.1)
          p.y += (Math.cos(theta) - 0.24) * rad * 0.82 + (u - 0.5) * 0.35
          const w = (0.17 + 0.26 * Math.sin(Math.PI * u) ** 0.7) * (1 - age) * (0.95 - k * 0.36),
            axis = this.screenAcross
              .clone()
              .multiplyScalar(w * 0.58)
              .addScaledVector(this.dir, w * 0.8)
          return [p.clone().sub(axis), p.clone().add(axis)]
        })
      }
    }
    this.flash.visible = hit >= 0 && hit < 0.15
    if (this.flash.visible) {
      const a = hit / 0.15
      this.flash.material.opacity = 1.0 * (1 - a) ** 1.6
      this.flash.scale.setScalar(0.72 + easeOut(a) * 0.55)
    }
    this.light.intensity = hit >= 0 && hit < 0.22 ? 24 * Math.exp(-hit * 18) : 0
    this.wave.visible = hit >= 0 && hit < 0.6
    if (this.wave.visible) {
      const a = hit / 0.6
      this.wave.material.uniforms.progress.value = easeOut(a)
      this.wave.material.uniforms.alpha.value = 0.3 * (1 - a) ** 1.6
    }
    this.sparkMesh.visible = hit >= 0 && hit < 0.75
    if (this.sparkMesh.visible) {
      const o = this.tmp
      this.sparks.forEach((s, i) => {
        const a = hit - s.delay,
          k = clamp(a / s.life),
          alive = a >= 0 && k < 1
        const p = this.contact.clone().addScaledVector(s.v, Math.max(0, a))
        p.y -= 3.8 * Math.max(0, a) ** 2
        if (p.y < 0.08) p.y = 0.08 + (0.08 - p.y) * 0.1
        o.position.copy(p)
        const v = s.v
          .clone()
          .add(vec(0, -7.6 * Math.max(0, a), 0))
          .normalize()
        o.quaternion.setFromUnitVectors(this.up, v)
        const fade = alive ? Math.pow(1 - k, 1.6) : 0
        o.scale.set(s.rad * fade, s.len * fade, s.rad * fade)
        o.updateMatrix()
        this.sparkMesh.setMatrixAt(i, o.matrix)
        this.col.set(s.warm ? 0xffbf65 : 0xb1f7e1).multiplyScalar(1.25 + fade * 0.65)
        this.sparkMesh.setColorAt(i, this.col)
      })
      this.sparkMesh.instanceMatrix.needsUpdate = true
      this.sparkMesh.instanceColor.needsUpdate = true
    }
    this.chipMesh.visible = hit >= 0 && hit < 2.05
    if (this.chipMesh.visible) {
      const o = this.tmp
      this.chips.forEach((s, i) => {
        const from = s.from === 'hit' ? this.contact : this.dest.clone().add(vec(0, 0.7, 0)),
          el = (s.from === 'hit' ? hit : breakT) - s.delay,
          k = clamp(el / s.life),
          age = Math.max(0, el)
        const alive = el >= 0 && k < 1 && (s.from === 'hit' || broken),
          p = from.clone().addScaledVector(s.v, age)
        p.y -= 4.4 * age * age
        if (p.y < 0.045) p.y = 0.045 + Math.min(0.2, (0.045 - p.y) * Math.exp(-age * 7) * 0.27)
        o.position.copy(p)
        o.rotation.set(s.rot.x * age, s.rot.y * age, s.rot.z * age)
        o.scale.setScalar(alive ? s.size * (1 - smooth(0.78, 1, k)) : 0)
        o.updateMatrix()
        this.chipMesh.setMatrixAt(i, o.matrix)
        this.col.set(s.seed > 0.5 ? 0x976b31 : 0x403a32)
        this.chipMesh.setColorAt(i, this.col)
      })
      this.chipMesh.instanceMatrix.needsUpdate = true
      this.chipMesh.instanceColor.needsUpdate = true
    }
    this.windMesh.visible = t > 0.84 && t < 1.59
    if (this.windMesh.visible) {
      const o = this.tmp
      this.windMotes.forEach((m, i) => {
        const dt = t - m.born,
          k = clamp(dt / m.life),
          f = dt >= 0 && k < 1 ? (1 - k) ** 1.3 : 0
        o.position
          .copy(this.path(m.born))
          .addScaledVector(this.side, m.side)
          .addScaledVector(this.dir, -0.82 - Math.max(0, dt) * 1.8)
        o.position.y += 0.63 + Math.max(0, dt) * m.drift.y
        o.position.addScaledVector(m.drift, Math.max(0, dt))
        o.quaternion.setFromUnitVectors(this.up, this.dir)
        o.scale.set(m.radius * f, m.length * f, m.radius * f)
        o.updateMatrix()
        this.windMesh.setMatrixAt(i, o.matrix)
      })
      this.windMesh.instanceMatrix.needsUpdate = true
    }
    this.breakMesh.visible = broken && t > BREAK && t < BREAK + 1.1
    if (this.breakMesh.visible) {
      const o = this.tmp
      this.breakSparks.forEach((m, i) => {
        const dt = t - m.born,
          k = clamp(dt / m.life),
          age = Math.max(0, dt),
          f = dt >= 0 && k < 1 ? (1 - k) ** 1.5 : 0
        o.position
          .copy(this.dest)
          .add(vec(0, 0.65, 0))
          .addScaledVector(m.v, age)
        o.position.y = Math.max(0.06, o.position.y - 4.2 * age * age)
        o.quaternion.setFromUnitVectors(
          this.up,
          m.v
            .clone()
            .add(vec(0, -8.4 * age, 0))
            .normalize(),
        )
        o.scale.set(m.size * f, m.len * f, m.size * f)
        o.updateMatrix()
        this.breakMesh.setMatrixAt(i, o.matrix)
      })
      this.breakMesh.instanceMatrix.needsUpdate = true
    }
    for (const p of this.puffs) {
      const origin = p.kind === 'wind' ? this.source : p.kind === 'hit' ? this.contact : this.dest,
        base = p.kind === 'wind' ? 0.64 : p.kind === 'hit' ? CONTACT : BREAK,
        age = t - base - p.delay,
        k = clamp(age / p.life),
        alive = age >= 0 && k < 1 && (p.kind !== 'break' || broken)
      p.s.visible = alive
      if (!alive) continue
      p.s.position.copy(origin).addScaledVector(p.v, age)
      p.s.position.y =
        p.kind === 'wind' ? 0.18 + age * 0.12 : p.kind === 'hit' ? 0.32 + age * 0.35 : 0.38 + age * 0.4
      p.s.material.opacity = (p.kind === 'wind' ? 0.29 : 0.39) * Math.sin(Math.PI * k) ** 0.75
      p.s.material.rotation = p.rot + age * 0.12
      p.s.scale.setScalar(p.radius * (0.6 + easeOut(k) * 2.1))
    }
  }
}
