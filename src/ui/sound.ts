// Short non-musical cues. Allocate the context only after a user gesture.
let context: AudioContext | undefined
export type Cue = 'click' | 'place' | 'attack' | 'trap' | 'win' | 'end'
export function sound(cue: Cue) {
  if (typeof AudioContext === 'undefined') return
  try {
    const ctx = (context ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime
    const [length, from, to, level] = {
      click: [0.045, 1200, 360, 0.028],
      place: [0.14, 360, 100, 0.075],
      attack: [0.21, 2050, 52, 0.11],
      trap: [0.23, 260, 1940, 0.055],
      win: [0.6, 820, 2400, 0.048],
      end: [0.4, 500, 52, 0.06],
    }[cue]
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const node = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      volume = ctx.createGain()
    node.buffer = buffer
    filter.type = 'bandpass'
    filter.Q.value = 1.3
    filter.frequency.setValueAtTime(from, now)
    filter.frequency.exponentialRampToValueAtTime(to, now + length)
    volume.gain.setValueAtTime(0.0001, now)
    volume.gain.exponentialRampToValueAtTime(level, now + 0.012)
    volume.gain.exponentialRampToValueAtTime(0.0001, now + length)
    node.connect(filter).connect(volume).connect(ctx.destination)
    node.start()
  } catch {
    /* Silent play when device audio is unavailable. */
  }
}
