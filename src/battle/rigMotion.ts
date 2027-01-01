/** Original segmented puppet curves: named GLB pivots are articulated, not
 * independently translated meshes. This module never changes duel state. */
export type RigMode = 'idle' | 'summon' | 'attack' | 'recoil' | 'static'
export type JointPose = { x?: number; y?: number; z?: number; breath?: number }
export type RigPose = Record<string, JointPose>
const pi = Math.PI
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const wave = (t: number, hz: number, phase = 0) => Math.sin(2 * pi * (t * hz + phase))
const pulse = (phase: number, start: number, end: number) =>
  phase <= start || phase >= end ? 0 : Math.sin(pi * ((phase - start) / (end - start)))

export function rigPose(
  model: string,
  mode: RigMode,
  elapsedSeconds: number,
  progress = 0,
  weight = 1,
  seed = 0,
): RigPose {
  const p = clamp(progress)
  const t = elapsedSeconds + seed * 0.137
  const idle = mode === 'idle' ? weight : 0
  const summon = mode === 'summon' ? (1 - p) ** 2 : 0
  const wind = mode === 'attack' ? pulse(p, 0, 0.32) : 0
  const thrust = mode === 'attack' ? pulse(p, 0.21, 0.72) : 0
  const recoil = mode === 'recoil' ? pulse(p, 0, 0.88) : 0
  const shake = recoil * wave(p, 3)
  const breath = idle * wave(t, 0.63)
  if (model === 'wild-ly') {
    // Front paws tuck at rest; a loaded crouch uncoils into the attack.
    // Tail counterbalances the body, ears flick independently, bell follows.
    const twitch = (phase: number) => idle * pulse(((t + phase) % 3.2) / 3.2, 0.62, 0.79)
    const out: RigPose = {
      fox_body: {
        breath: 0.028 * breath - 0.06 * wind - 0.05 * summon,
        z: -0.06 * wind + 0.04 * thrust,
      },
      fox_tail: {
        y: 0.24 * idle * wave(t, 0.5) - 0.21 * wind + 0.29 * thrust + 0.11 * shake,
        z: 0.09 * idle * wave(t, 0.7, 0.2) + 0.21 * summon - 0.18 * thrust,
      },
      fox_ear_l: {
        z: -0.08 + 0.24 * twitch(0) + 0.31 * wind - 0.18 * thrust + 0.17 * shake,
        x: 0.09 * idle * wave(t, 0.91) + 0.15 * summon,
      },
      fox_ear_r: {
        z: -0.05 + 0.23 * twitch(1.4) + 0.28 * wind - 0.15 * thrust - 0.16 * shake,
        x: -0.09 * idle * wave(t, 0.81, 0.25) - 0.15 * summon,
      },
      fox_bell: { z: 0.19 * idle * wave(t, 0.72, 0.18) - 0.25 * wind + 0.35 * thrust + 0.15 * shake },
    }
    for (let i = 0; i < 4; i++) {
      const front = i < 2 ? -1 : 1
      out['fox_leg_' + i] = {
        z:
          front *
          (0.11 + 0.042 * idle * wave(t, 0.7, i * 0.15) + 0.26 * wind + 0.2 * summon - 0.34 * thrust),
        x: 0.06 * idle * wave(t, 0.7, i * 0.25),
      }
    }
    return out
  }
  if (model === 'gear-cang') {
    const out: RigPose = {
      crab_body: { breath: 0.023 * breath - 0.03 * wind, z: 0.035 * idle * wave(t, 0.6) + 0.08 * shake },
      crab_legs_l: { x: 0.065 * idle * wave(t, 0.77) + 0.14 * summon + 0.12 * wind - 0.08 * thrust },
      crab_legs_r: {
        x: -0.065 * idle * wave(t, 0.77, 0.47) - 0.14 * summon - 0.12 * wind + 0.08 * thrust,
      },
    }
    for (const [side, sign] of [
      ['l', -1],
      ['r', 1],
    ] as const) {
      const motor = idle * wave(t, 0.58, sign > 0 ? 0.42 : 0)
      out['crab_arm_' + side] = {
        y: sign * (0.055 * motor + 0.19 * wind - 0.12 * thrust),
        z: 0.11 * motor - 0.2 * summon + 0.24 * wind - 0.19 * thrust + 0.13 * shake,
      }
      // Two fingers are actual separate child meshes; the open gap closes,
      // not just whole-arm rotation. Unequal offsets read as machinery.
      const pinch =
        0.04 +
        (0.17 * idle * (wave(t, 0.7, sign > 0 ? 0.48 : 0.08) + 1)) / 2 +
        0.24 * summon -
        0.13 * wind +
        0.43 * thrust +
        0.14 * recoil
      out['crab_finger_' + side + '_a'] = { y: pinch }
      out['crab_finger_' + side + '_b'] = { y: -pinch }
    }
    return out
  }
  return {}
}

export function idleWindow(time: number, economical: boolean, occupied: number) {
  // Continuous gentle idle on a capable GPU; on software/packed fields one
  // short, eased gesture every four seconds. No perpetual busy idle.
  const limited = economical || occupied > 4
  const cycle = ((time % 4200) + 4200) % 4200
  const weight = limited ? (cycle < 1050 ? Math.sin((pi * cycle) / 1050) : 0) : 1
  return { weight, tick: weight > 0 ? Math.floor(time / (limited ? 240 : 100)) : -1 }
}
