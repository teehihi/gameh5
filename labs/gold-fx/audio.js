/* global window, fetch, MediaRecorder, Blob, setTimeout */
import cloth from './audio/cloth.wav'
import wind from './audio/sword-wind.wav'
import edge from './audio/edge.wav'
import clang from './audio/clang.wav'
import metal from './audio/metal-body.wav'
import bass from './audio/bass-thud.wav'
import debris from './audio/debris.wav'
import chip from './audio/chip.wav'
import landing from './audio/landing.wav'
import latch from './audio/latch.wav'
import { CONTACT, BREAK, END } from './fx.js'
const urls = { cloth, wind, edge, clang, metal, bass, debris, chip, landing, latch }
// [offset seconds, sampled source, peak-free bus gain, playback ratio,
//  stereo pan, low-pass Hz, optional presentation-only destroy requirement].
export const CUES = [
  [0.565, 'cloth', 0.27, 0.96, -0.48, 3600],
  [0.746, 'latch', 0.1, 1.11, 0.32, 7400],
  [0.821, 'wind', 0.43, 0.85, -0.12, 7300],
  [0.885, 'edge', 0.18, 0.82, 0.16, 5900],
  [CONTACT - 0.012, 'clang', 0.49, 0.82, 0.32, 9400],
  [CONTACT, 'metal', 0.75, 0.89, 0.36, 7800],
  [CONTACT + 0.009, 'bass', 0.42, 0.88, 0.16, 360],
  [CONTACT + 0.105, 'chip', 0.2, 1.09, 0.51, 5600],
  [BREAK + 0.015, 'debris', 0.37, 0.91, 0.34, 6700, true],
  [BREAK + 0.092, 'latch', 0.21, 0.84, 0.45, 6600, true],
  [BREAK + 0.19, 'chip', 0.24, 0.91, 0.5, 7000, true],
  [BREAK + 0.36, 'chip', 0.14, 1.17, 0.13, 5800, true],
  [2.24, 'landing', 0.24, 0.94, -0.41, 2500],
]
export class LabAudio {
  async init() {
    if (!this.ctx) {
      const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)())
      this.dest = ctx.createMediaStreamDestination()
      this.master = ctx.createGain()
      this.master.gain.value = 0.88
      this.comp = ctx.createDynamicsCompressor()
      this.comp.threshold.value = -12
      this.comp.knee.value = 10
      this.comp.ratio.value = 4
      this.comp.attack.value = 0.003
      this.comp.release.value = 0.19
      this.comp.connect(this.master)
      this.master.connect(ctx.destination)
      this.master.connect(this.dest)
      this.sounds = {}
      this.nodes = []
      await Promise.all(
        Object.entries(urls).map(async ([key, url]) => {
          const bytes = await fetch(url).then((r) => r.arrayBuffer())
          this.sounds[key] = await ctx.decodeAudioData(bytes)
        }),
      )
    }
    await this.ctx.resume()
  }
  stop() {
    for (const node of this.nodes ?? []) {
      try {
        node.stop()
      } catch {
        /* Already stopped or disconnected. */
      }
    }
    this.nodes = []
  }
  schedule({ time = 0, speed = 1, enabled = true, broken = true, at } = {}) {
    this.stop()
    if (!enabled || !this.ctx) return
    const now = at ?? this.ctx.currentTime + 0.035
    for (const [when, name, level, rate, pan, cut, requiresBreak] of CUES) {
      if (when < time - 0.025 || (requiresBreak && !broken)) continue
      const source = this.ctx.createBufferSource()
      source.buffer = this.sounds[name]
      source.playbackRate.value = rate * speed
      const lp = this.ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = cut
      lp.Q.value = 0.65
      const hp = this.ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = name === 'bass' ? 36 : 50
      hp.Q.value = 0.6
      const gain = this.ctx.createGain()
      gain.gain.value = level
      const stereo = this.ctx.createStereoPanner()
      stereo.pan.value = pan
      source.connect(hp).connect(lp).connect(gain).connect(stereo).connect(this.comp)
      const start = now + Math.max(0, (when - time) / speed)
      source.start(start)
      if (name === 'wind') stereo.pan.linearRampToValueAtTime(0.29, start + 0.22 / speed)
      this.nodes.push(source)
      source.onended = () => {
        try {
          source.disconnect()
          hp.disconnect()
          lp.disconnect()
          gain.disconnect()
          stereo.disconnect()
        } catch {
          /* Already stopped or disconnected. */
        }
      }
    }
  }
  async recordAudioOnly(broken = true) {
    await this.init()
    this.stop()
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/mp4'
    const chunks = [],
      rec = new MediaRecorder(this.dest.stream, { mimeType: mime, audioBitsPerSecond: 128000 })
    const done = new Promise((resolve) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType }))
    })
    rec.start()
    const start = this.ctx.currentTime + 0.07
    this.schedule({ at: start, broken })
    await new Promise((r) => setTimeout(r, (END + 0.16) * 1000))
    rec.stop()
    return done
  }
}
