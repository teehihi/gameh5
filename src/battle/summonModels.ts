import foxUrl from '../assets/wild-ly.glb?inline'

export const MODELS: Record<string, string> = { 'wild-ly': foxUrl }
export const hasSummonModel = (id: string) => Object.hasOwn(MODELS, id)
