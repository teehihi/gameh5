/* Presentation-only timing, authored to 30fps contact frame 11. The
 * animation and sample sound share t=0; no outcome is applied to game state. */
export const CONTACT = 1 / 3
export const HITSTOP = 2 / 60
export const DURATION = 1.04
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (a,b,t) => { const q=clamp((t-a)/(b-a));return q*q*(3-2*q) }
export const out = x => 1-(1-clamp(x))**3
export const bodyTime = t => t <= CONTACT ? t : CONTACT + Math.max(0,t-CONTACT-HITSTOP)
export function rootProgress(t) {
 const b=bodyTime(t)
 if(b<.135) return -.035*ease(0,.135,b)
 if(b<CONTACT){const q=clamp((b-.135)/(CONTACT-.135));return -.035+1.035*(q*q*(3-2*q))}
 if(b<.43)return 1-.045*ease(CONTACT,.43,b)
 if(b<.86)return .955*(1-ease(.43,.86,b))
 return 0
}
// Small critically damped-ish reaction; actual defender clip controls limbs.
export function recoil(t){const q=Math.max(0,t-CONTACT-HITSTOP);return t<CONTACT+HITSTOP?0:Math.exp(-q*12)*Math.sin(q*18)}
