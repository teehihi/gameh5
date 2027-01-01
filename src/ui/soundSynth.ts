// Original synthesized game sound *effects*, not music. Deterministic noise,
// resonant transients, envelopes and short chirps; no recorded/source audio.
// Shared by live WebAudio and offline QA audio rendering.
export const SAMPLE_RATE = 22050
export const cues = [
  'click',
  'place',
  'draw',
  'turn',
  'summon-wild',
  'summon-moon',
  'summon-sun',
  'summon-gear',
  'attack-wild',
  'attack-moon',
  'attack-sun',
  'attack-gear',
  'contact-wild',
  'contact-moon',
  'contact-sun',
  'contact-gear',
  'guard',
  'shatter',
  'damage',
  'heal',
  'boost',
  'trap',
  'spell-wild',
  'spell-moon',
  'spell-sun',
  'spell-gear',
  'win',
  'end',
] as const
export type Cue = (typeof cues)[number]
type Layer = {
  at: number
  duration: number
  from: number
  to: number
  level: number
  kind: 'tone' | 'noise'
  rough?: number
  attack?: number
  decay?: number
}
const tone = (
  at: number,
  duration: number,
  from: number,
  to: number,
  level: number,
  rough = 0,
): Layer => ({ at, duration, from, to, level, kind: 'tone', rough, attack: 0.009, decay: 4 })
const noise = (
  at: number,
  duration: number,
  from: number,
  to: number,
  level: number,
  attack = 0.009,
): Layer => ({ at, duration, from, to, level, kind: 'noise', attack, decay: 4.3 })
const thunk = (at = 0, level = 0.22) => [
  tone(at, 0.18, 130, 38, level, 0.16),
  noise(at, 0.08, 1200, 270, level * 0.85, 0.002),
]
const paper = (at = 0) => [
  noise(at, 0.15, 2600, 620, 0.19, 0.035),
  noise(at + 0.032, 0.065, 5300, 1350, 0.085, 0.004),
]
const bell = (at: number, base: number, level: number) => [
  tone(at, 0.46, base, base * 0.985, level, 0.05),
  tone(at, 0.31, base * 1.418, base * 1.41, level * 0.62, 0.02),
  tone(at, 0.22, base * 2.18, base * 2.16, level * 0.34, 0.02),
]
const patches: Record<Cue, Layer[]> = {
  click: [noise(0, 0.035, 3700, 900, 0.065, 0.002), tone(0, 0.053, 760, 460, 0.035, 0.1)],
  place: [...paper(), ...thunk(0.048, 0.13)],
  draw: [noise(0, 0.21, 850, 3300, 0.14, 0.05), noise(0.12, 0.07, 3600, 980, 0.085, 0.004)],
  turn: [...paper(0), tone(0.04, 0.17, 260, 155, 0.105, 0.22), ...bell(0.09, 590, 0.06)],
  'summon-wild': [
    ...thunk(0, 0.18),
    noise(0.025, 0.36, 460, 2900, 0.21, 0.1),
    ...bell(0.25, 850, 0.13),
    noise(0.31, 0.17, 4000, 900, 0.14, 0.008),
  ],
  'summon-moon': [
    ...thunk(0, 0.12),
    noise(0.02, 0.38, 700, 4700, 0.13, 0.12),
    ...bell(0.23, 1160, 0.1),
    tone(0.14, 0.36, 380, 690, 0.105, 0.14),
  ],
  'summon-sun': [
    ...thunk(0, 0.25),
    noise(0.02, 0.34, 500, 2400, 0.24, 0.07),
    tone(0.11, 0.25, 135, 310, 0.15, 0.18),
    ...bell(0.26, 620, 0.09),
  ],
  'summon-gear': [
    ...thunk(0, 0.22),
    noise(0.02, 0.25, 420, 1900, 0.19, 0.025),
    tone(0.1, 0.23, 225, 490, 0.15, 0.5),
    ...bell(0.29, 510, 0.095),
  ],
  'attack-wild': [
    noise(0, 0.24, 600, 5200, 0.27, 0.085),
    tone(0.02, 0.16, 155, 83, 0.105, 0.26),
    noise(0.12, 0.13, 4100, 990, 0.18, 0.025),
  ],
  'attack-moon': [
    tone(0, 0.23, 460, 1060, 0.115, 0.09),
    noise(0.015, 0.23, 1000, 3400, 0.17, 0.07),
    tone(0.095, 0.14, 1160, 430, 0.085, 0.2),
  ],
  'attack-sun': [noise(0, 0.22, 460, 4400, 0.24, 0.055), tone(0.03, 0.19, 190, 82, 0.16, 0.45)],
  'attack-gear': [
    tone(0, 0.24, 180, 520, 0.18, 0.7),
    noise(0.035, 0.18, 430, 1800, 0.16, 0.04),
    tone(0.12, 0.09, 540, 230, 0.1, 0.7),
  ],
  'contact-wild': [
    ...thunk(0, 0.3),
    noise(0.006, 0.13, 6200, 1050, 0.31, 0.002),
    tone(0.035, 0.12, 420, 120, 0.1, 0.32),
  ],
  'contact-moon': [
    ...thunk(0, 0.2),
    ...bell(0.012, 900, 0.13),
    noise(0.005, 0.18, 4200, 550, 0.21, 0.004),
  ],
  'contact-sun': [
    ...thunk(0, 0.34),
    noise(0.009, 0.18, 4100, 340, 0.3, 0.002),
    tone(0.02, 0.2, 130, 40, 0.16, 0.5),
  ],
  'contact-gear': [
    ...thunk(0, 0.28),
    ...bell(0.006, 490, 0.17),
    noise(0.025, 0.16, 4500, 900, 0.2, 0.004),
  ],
  guard: [...thunk(0, 0.21), ...bell(0.002, 720, 0.2), tone(0.035, 0.18, 280, 105, 0.14, 0.23)],
  shatter: [
    noise(0, 0.12, 6800, 1500, 0.29, 0.002),
    noise(0.035, 0.16, 4900, 760, 0.22, 0.004),
    noise(0.09, 0.14, 3200, 410, 0.16, 0.003),
    tone(0.02, 0.13, 270, 62, 0.08, 0.32),
  ],
  damage: [tone(0, 0.27, 185, 62, 0.19, 0.17), noise(0.012, 0.13, 840, 180, 0.13, 0.006)],
  heal: [...bell(0, 760, 0.1), noise(0.02, 0.29, 700, 2100, 0.08, 0.04)],
  boost: [tone(0, 0.2, 320, 680, 0.1, 0.12), noise(0.02, 0.14, 1300, 3200, 0.1, 0.025)],
  trap: [
    ...paper(0),
    tone(0.09, 0.15, 360, 110, 0.15, 0.38),
    noise(0.18, 0.16, 1700, 5200, 0.19, 0.02),
    ...bell(0.14, 550, 0.075),
  ],
  'spell-wild': [
    noise(0, 0.31, 2900, 670, 0.19, 0.06),
    tone(0.03, 0.21, 340, 150, 0.075, 0.2),
    ...bell(0.15, 740, 0.075),
  ],
  'spell-moon': [
    tone(0, 0.32, 490, 930, 0.12, 0.1),
    noise(0.04, 0.26, 1350, 4100, 0.14, 0.055),
    ...bell(0.18, 1020, 0.07),
  ],
  'spell-sun': [
    noise(0, 0.32, 370, 3600, 0.23, 0.04),
    tone(0.025, 0.25, 185, 410, 0.13, 0.36),
    ...bell(0.16, 680, 0.065),
  ],
  'spell-gear': [
    tone(0, 0.27, 120, 370, 0.14, 0.65),
    noise(0.04, 0.22, 860, 2800, 0.17, 0.025),
    ...bell(0.13, 510, 0.09),
  ],
  win: [...thunk(0, 0.15), ...bell(0.08, 790, 0.15), noise(0.1, 0.4, 1000, 4300, 0.1, 0.09)],
  end: [
    ...thunk(0, 0.21),
    tone(0.04, 0.35, 300, 65, 0.15, 0.22),
    noise(0.07, 0.24, 1400, 190, 0.105, 0.04),
  ],
}
function hash(text: string) {
  let x = 2166136261
  for (const ch of text) x = Math.imul(x ^ ch.charCodeAt(0), 16777619)
  return x >>> 0
}
export function synthSfx(cue: Cue, rate = SAMPLE_RATE): Float32Array {
  const layers = patches[cue]
  const n = Math.ceil((Math.max(...layers.map((l) => l.at + l.duration)) + 0.012) * rate)
  const samples = new Float32Array(n)
  let seed = hash(cue) || 1
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return ((seed >>> 0) / 4294967296) * 2 - 1
  }
  for (const l of layers) {
    let phase = 0,
      low = 0,
      slower = 0
    const offset = Math.round(l.at * rate),
      length = Math.min(n - offset, Math.ceil(l.duration * rate))
    for (let i = 0; i < length; i++) {
      const time = i / rate,
        p = i / length,
        freq = l.from * (l.to / l.from) ** p
      // Raised-cosine short onset and a fade to zero prevent clicks.
      const attack = Math.min(1, time / (l.attack ?? 0.008))
      const release = Math.min(1, (length - i) / (rate * 0.035))
      const env = Math.sin((attack * Math.PI) / 2) ** 2 * Math.exp(-(l.decay ?? 4) * p) * release
      let v: number
      if (l.kind === 'noise') {
        const x = random(),
          a = 1 - Math.exp((-2 * Math.PI * Math.min(freq, rate * 0.43)) / rate)
        const b = 1 - Math.exp((-2 * Math.PI * Math.max(28, freq * 0.24)) / rate)
        low += a * (x - low)
        slower += b * (x - slower)
        v = (low - slower) * 2.25
      } else {
        phase += (2 * Math.PI * freq) / rate
        v =
          Math.sin(phase) +
          (l.rough ?? 0) * (0.4 * Math.sin(phase * 2.03) + 0.24 * Math.sin(phase * 3.37))
      }
      samples[offset + i] += v * l.level * env
    }
  }
  // Gentle limiter for the combined transient; no hard clipping or excessive level.
  for (let i = 0; i < n; i++) samples[i] = Math.tanh(samples[i] * 1.12) * 0.86
  return samples
}
export type TimedCue = { cue: Cue; ms: number }
export function renderSoundTimeline(
  events: TimedCue[],
  durationMs: number,
  rate = SAMPLE_RATE,
): Float32Array {
  const result = new Float32Array(Math.ceil((durationMs / 1000) * rate))
  for (const e of events) {
    const pcm = synthSfx(e.cue, rate),
      start = Math.round((e.ms / 1000) * rate)
    for (let i = Math.max(0, -start); i < pcm.length && i + start < result.length; i++)
      result[i + start] += pcm[i]
  }
  for (let i = 0; i < result.length; i++) result[i] = Math.tanh(result[i] * 0.82)
  return result
}
