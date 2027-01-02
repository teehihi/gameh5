const tags = ['N', 'R', 'SR', 'SSR', 'UR'] as const
type Tag = (typeof tags)[number]
export type CardFinish = { tag?: Tag }

// This is a temporary visual proof for the whole UI, not a card property.
// Neither rule evaluation, storage, nor the collection filters use these values.
export function parseProof(query: string): CardFinish {
  const options = new URLSearchParams(query)
  if (options.get('preview') !== 'card') return {}
  return { tag: tags.find((name) => name === options.get('tag')) }
}
export const printProof = parseProof(typeof location === 'undefined' ? '' : location.search)
