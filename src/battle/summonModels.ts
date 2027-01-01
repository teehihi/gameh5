import foxUrl from '../assets/wild-ly.glb?inline'
import crabUrl from '../assets/gear-cang.glb?inline'

export const MODELS: Record<string, string> = { 'wild-ly': foxUrl, 'gear-cang': crabUrl }
export const hasSummonModel = (id: string) => Object.hasOwn(MODELS, id)
