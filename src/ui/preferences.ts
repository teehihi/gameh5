import { z } from 'zod'
import { factions, validateDeck, type Faction } from '../engine/catalog'
export type Saved = Partial<Record<Faction, string[]>>
const actor = z.enum(factions)
const settings = z.object({
  selected: actor,
  opponent: z.union([actor, z.literal('random')]),
  order: z.enum(['player', 'bot', 'random']),
  audio: z.boolean(),
  decks: z.partialRecord(actor, z.array(z.string())),
  fast: z.boolean(),
  models3d: z.boolean().default(true),
})
export type Settings = z.infer<typeof settings>
const key = 'gameh5.preferences.v1'
export function loadSettings(): Settings {
  try {
    const outcome = settings.safeParse(JSON.parse(localStorage.getItem(key) ?? '{}'))
    if (outcome.success) {
      const data = outcome.data
      for (const f of factions) {
        const list = data.decks[f]
        if (list && validateDeck(list, f)) delete data.decks[f]
      }
      return data
    }
  } catch {
    /* Storage might be disabled. */
  }
  return {
    selected: 'moon',
    opponent: 'random',
    order: 'player',
    audio: true,
    decks: {},
    fast: false,
    models3d: true,
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(key, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
