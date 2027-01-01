import { SAMPLE_RATE, synthSfx, type Cue } from './soundSynth'
export type { Cue } from './soundSynth'

// Cache original short PCM effects; one limiter/master keeps stacked effects
// from clipping. Start audio only with the normal user gesture policy.
let context: AudioContext | undefined
let master: GainNode | undefined
let enabled = true
const buffers = new Map<Cue, AudioBuffer>()
export const setSoundEnabled = (value: boolean) => {
  enabled = value
  if (master && context) {
    master.gain.cancelScheduledValues(context.currentTime)
    master.gain.setTargetAtTime(value ? 0.75 : 0, context.currentTime, 0.015)
  }
}
export function sound(cue: Cue, delay = 0) {
  if (!enabled || typeof AudioContext === 'undefined') return
  try {
    const ctx = (context ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    if (!master) {
      master = ctx.createGain()
      master.gain.value = 0.75
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -16
      limiter.knee.value = 18
      limiter.ratio.value = 3.5
      limiter.attack.value = 0.002
      limiter.release.value = 0.14
      master.connect(limiter).connect(ctx.destination)
    }
    let buffer = buffers.get(cue)
    if (!buffer) {
      const data = synthSfx(cue)
      buffer = ctx.createBuffer(1, data.length, SAMPLE_RATE)
      buffer.getChannelData(0).set(data)
      buffers.set(cue, buffer)
    }
    const node = ctx.createBufferSource()
    node.buffer = buffer
    node.connect(master)
    node.start(ctx.currentTime + Math.max(0, delay) / 1000)
    // A lightweight, optional observation hook for accessibility/QA. No game
    // action or input depends on it. Our real-frame recorder reuses exact cues.
    window.dispatchEvent(
      new CustomEvent('gameh5:sfx', { detail: { cue, ms: performance.now() + Math.max(0, delay) } }),
    )
    node.onended = () => node.disconnect()
  } catch {
    /* Silent play if sound is unavailable. */
  }
}
