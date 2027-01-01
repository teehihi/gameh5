import { describe, expect, it } from 'vitest'
import { clashPose, reactionPose, CLASH_MS, CONTACT_MS } from '../src/battle/clashMotion'

describe('presentation-only clash timing', () => {
  it('winds back, reaches the selected opponent at contact, and returns', () => {
    expect(clashPose(60).distance).toBeLessThan(0)
    expect(clashPose(CONTACT_MS).distance).toBeGreaterThan(0.85)
    expect(clashPose(CONTACT_MS).contact).toBe(true)
    expect(clashPose(CLASH_MS)).toMatchObject({ distance: 0, done: true })
  })
  it('shows a blocked attack stopping short and keeps the defeated model until contact', () => {
    expect(clashPose(CONTACT_MS, true).distance).toBeLessThan(clashPose(CONTACT_MS).distance)
    expect(reactionPose(CONTACT_MS - 10, true).scale).toBe(1)
    expect(reactionPose(CLASH_MS, true).gone).toBe(true)
    expect(reactionPose(CLASH_MS, false).scale).toBe(1)
  })
})
