const tags = ['N', 'R', 'SR', 'SSR', 'UR'] as const
type Tag = (typeof tags)[number]
export type CardFinish = { tag?: Tag; frame?: 'vip'; energy?: number }

// The proof rail has space for twelve icons. This limit belongs only to the print.
export const printableEnergy = (n?: number) =>
  n !== undefined && Number.isInteger(n) && n > 0 && n <= 12 ? n : undefined

// This is a temporary visual proof for the whole UI, not a card property.
// Neither rule evaluation, storage, nor the collection filters use these values.
export function parseProof(query: string): CardFinish {
  const options = new URLSearchParams(query)
  if (options.get('preview') !== 'card') return {}
  return {
    tag: tags.find((name) => name === options.get('tag')),
    frame: options.get('frame') === 'vip' ? 'vip' : undefined,
    energy: printableEnergy(Number(options.get('energy'))),
  }
}
export const printProof = parseProof(typeof location === 'undefined' ? '' : location.search)
