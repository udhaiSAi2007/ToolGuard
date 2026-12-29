const bucket = 'toolguard-offline-v1'
const fallback = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(fallback, {
        cache: 'reload',
        credentials: 'omit',
        redirect: 'error',
      })
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
        throw new Error('Offline page unavailable')
      }
      const cache = await caches.open(bucket)
      await cache.put(fallback, response)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('toolguard-offline-') && key !== bucket) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

// Only full page navigations get a fallback. Never store workspace or API responses.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || /^\/(api|_next)(\/|$)/.test(url.pathname)) return
  event.respondWith(
    fetch(request).catch(async () => {
      const cache = await caches.open(bucket)
      return (await cache.match(fallback)) || Response.error()
    }),
  )
})
