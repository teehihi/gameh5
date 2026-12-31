/* global assets, version, self, caches, URL, fetch */
// Reuse immutable content across offline starts. A new worker waits for the
// previous tabs to close so an ongoing game never mixes asset versions.
const scope = self.registration.scope
const prefix = 'gameh5:' + scope + ':'
const key = prefix + version
const known = new Set(assets.map((path) => new URL(path, scope).href))
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(key).then((cache) => cache.addAll([...known])))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const old of await caches.keys()) {
        if (old.startsWith(prefix) && old !== key) await caches.delete(old)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = '' // SVG fragment identifiers share the same cached file.
  if (url.href === scope) url.pathname += 'index.html'
  if (!known.has(url.href)) return
  event.respondWith(caches.open(key).then(async (cache) => (await cache.match(url.href)) ?? fetch(req)))
})
