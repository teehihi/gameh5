import { describe, expect, it } from 'vitest'
import { idleWindow, rigPose } from '../src/battle/rigMotion'
import { planDuelAudio } from '../src/battle/combatSound'
import { cues, synthSfx } from '../src/ui/soundSynth'
import type { Entry } from '../src/engine/model'

const event = (p: Partial<Entry>): Entry => ({ type: 'attack', seat: 0, turn: 3, text: '', ...p })
describe('articulated presentation', () => {
  it('independently moves fox tail and ears, breath and crab fingers in idle', () => {
    const a = rigPose('wild-ly', 'idle', 0.25),
      b = rigPose('wild-ly', 'idle', 1.2)
    expect(a.fox_tail.y).not.toEqual(b.fox_tail.y)
    expect(a.fox_ear_l.x).not.toEqual(b.fox_ear_l.x)
    expect(a.fox_body.breath).not.toEqual(b.fox_body.breath)
    const c = rigPose('gear-cang', 'idle', 0.3),
      d = rigPose('gear-cang', 'idle', 1.1)
    expect(c.crab_finger_l_a.y).not.toEqual(d.crab_finger_l_a.y)
    expect(c.crab_finger_l_a.y).toEqual(-c.crab_finger_l_b.y!)
  })
  it('the actual attack pose changes paws and pincers; static stays the same', () => {
    expect(rigPose('wild-ly', 'attack', 0, 0.15).fox_leg_0.z).not.toEqual(
      rigPose('wild-ly', 'attack', 0, 0.48).fox_leg_0.z,
    )
    expect(rigPose('gear-cang', 'attack', 0, 0.47).crab_finger_l_a.y!).toBeGreaterThan(0.3)
    expect(rigPose('wild-ly', 'static', 1)).toEqual(rigPose('wild-ly', 'static', 11))
    expect(idleWindow(2000, true, 2).weight).toBe(0)
    expect(idleWindow(500, true, 2).weight).toBeGreaterThan(0.8)
    expect(idleWindow(2000, false, 2).weight).toBe(1)
  })
})
describe('short original sound effects', () => {
  it('all cues are deterministic, audible finite and not clipped', () => {
    for (const cue of cues) {
      const a = synthSfx(cue),
        b = synthSfx(cue)
      expect(a).toEqual(b)
      expect(a.length).toBeGreaterThan(100)
      expect(a.length).toBeLessThan(22050 * 1.5)
      let max = 0,
        sum = 0
      for (const n of a) {
        max = Math.max(max, Math.abs(n))
        sum += n * n
      }
      expect(Number.isFinite(sum)).toBe(true)
      expect(max).toBeLessThan(0.95)
      expect(sum / a.length).toBeGreaterThan(0.000001)
    }
    expect(synthSfx('attack-wild')).not.toEqual(synthSfx('attack-gear'))
  })
  it('normal strike uses authoritative contact/break/damage, canceled trap substitutes guard', () => {
    const strike = event({ card: 'wild-ly', lane: 0, target: 3 })
    const hit = planDuelAudio([
      strike,
      event({ type: 'break', seat: 1, card: 'gear-cang', lane: 3 }),
      event({ type: 'damage', seat: 1, amount: 50 }),
    ])
    expect(hit.now.map((x) => x.cue)).toEqual(['attack-wild'])
    expect(hit.contact.map((x) => x.cue)).toEqual(['contact-wild', 'shatter', 'damage'])
    const cancel = planDuelAudio([
      strike,
      event({ type: 'trap', seat: 1, card: 'sun-khien' }),
      event({ type: 'cancel', seat: 1 }),
    ])
    expect(cancel.now.map((x) => x.cue)).toEqual(['attack-wild', 'trap'])
    expect(cancel.contact.map((x) => x.cue)).toEqual(['guard'])
    expect(
      cancel.contact.some(
        (x) => x.cue === 'damage' || x.cue === 'shatter' || x.cue.startsWith('contact-'),
      ),
    ).toBe(false)
  })
})
