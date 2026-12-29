import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'
import manifest from '../apps/web/app/manifest'

const origin = 'https://toolguard.test'
function worker() {
  const events = new Map<string, (event: unknown) => void>()
  const cache = new Map<string, Response>()
  const fetch = vi.fn(async () => new Response('offline', { headers: { 'content-type': 'text/html' } }))
  const remove = vi.fn()
  runInNewContext(readFileSync('apps/web/public/sw.js', 'utf8'), {
    self: {
      location: { origin },
      addEventListener: events.set.bind(events),
      skipWaiting: vi.fn(),
      clients: { claim: vi.fn() },
    },
    caches: {
      open: async () => ({ put: cache.set.bind(cache), match: cache.get.bind(cache) }),
      keys: async () => ['other', 'toolguard-offline-v0', 'toolguard-offline-v1'],
      delete: remove,
    },
    URL,
    Response,
    fetch,
  })
  function send(type: string, path = '/', method = 'GET', mode = 'navigate') {
    let result: Promise<Response> | undefined
    const capture = (value: Promise<Response>) => {
      result = value
    }
    events.get(type)!({
      request: { url: new URL(path, origin).href, mode, method },
      waitUntil: capture,
      respondWith: capture,
    })
    return result
  }
  return { send, cache, fetch, remove }
}

it('only caches the public offline page and preserves unrelated caches', async () => {
  const { send, cache, fetch, remove } = worker()
  await send('install')
  await send('activate')
  expect(remove.mock.calls).toEqual([['toolguard-offline-v0']])
  fetch.mockResolvedValueOnce(new Response('private'))
  expect(await (await send('fetch', manifest().start_url))?.text()).toBe('private')
  fetch.mockRejectedValueOnce(new Error('offline'))
  expect(await (await send('fetch', '/desk'))?.text()).toBe('offline')
  expect([...cache.keys()]).toEqual(['/offline.html'])
})

it('leaves authentication, uploads, data requests and other origins alone', () => {
  const { send, fetch } = worker()
  expect(send('fetch', '/api/auth/callback/github')).toBeUndefined()
  expect(send('fetch', '/api/files', 'POST')).toBeUndefined()
  expect(send('fetch', '/desk', 'GET', 'cors')).toBeUndefined()
  expect(send('fetch', 'https://other.test')).toBeUndefined()
  expect(fetch).not.toHaveBeenCalled()
})
