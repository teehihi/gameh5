// Presentation-only timeline. Duel outcomes are already resolved exactly once
// by the rule engine; this curve never schedules or applies a game action.
export const CLASH_MS = 700
export const CONTACT_MS = 280
const smooth = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number) => Math.max(0, Math.min(1, x))

export function clashPose(age: number, cancelled = false) {
  const p = clamp(age / CLASH_MS)
  const contact = CONTACT_MS / CLASH_MS
  // Crouch, leap, land, recoil: a small backswing gives weight to the strike.
  const wind = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) : 0
  const outward = smooth(clamp((p - 0.12) / (contact - 0.12)))
  const recovery = 1 - smooth(clamp((p - 0.48) / 0.52))
  const travel = cancelled ? 0.66 : 0.89
  return {
    distance: travel * outward * recovery - 0.09 * wind,
    lift: Math.sin(Math.PI * clamp((p - 0.14) / (contact - 0.09))) * 0.21,
    scale: 1 + outward * recovery * 0.14 - 0.1 * wind,
    lean: outward * recovery * 0.1 - wind * 0.13,
    contact: age >= CONTACT_MS,
    done: p === 1,
  }
}

export function reactionPose(age: number, destroyed: boolean) {
  const t = clamp((age - CONTACT_MS) / (CLASH_MS - CONTACT_MS))
  const recoil = Math.sin(t * Math.PI * 3) * (1 - t)
  return {
    recoil: age < CONTACT_MS ? 0 : recoil,
    scale: destroyed ? 1 - smooth(t) * 0.98 : 1 - Math.max(0, recoil) * 0.12,
    gone: destroyed && t === 1,
  }
}
