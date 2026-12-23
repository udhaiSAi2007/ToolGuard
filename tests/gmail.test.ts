import { describe, expect, it, vi } from 'vitest'
import { initialize, run } from '../apps/gateway/service'
import { gmailScope, readInboxPreviews } from '../packages/security/gmail'
import { injectedEmail } from '../packages/security/adapters'
import { prepare } from '../apps/gateway/provider'
import type { ChatCommand } from '../packages/core/types'

const actor = { id: 'reader', workspaceId: 'one', demo: false, name: 'Reader', email: 'reader@example.test' }
function fixture() {
  const s = initialize(actor)
  const cmd: ChatCommand = { type: 'chat', text: 'Read my latest email.', agentId: s.agents[0].id }
  const plan = prepare(actor, cmd)
  if (typeof plan === 'string') throw Error()
  run(s, actor, cmd)
  const decision = { ...s.requests[0], status: 'executing' as const }
  const consent = {
    userId: actor.id,
    workspaceId: 'one',
    scopes: [gmailScope],
    expiresAt: Date.now() + 60000,
    revoked: false,
  }
  const message = { id: 'one', labelIds: ['INBOX'], snippet: 'Review moved to Friday.' }
  const get = vi.fn(async (r: { url: string }) =>
    Response.json(r.url.includes('/messages?') ? { messages: [{ id: 'one' }] } : message),
  )
  const open = () => readInboxPreviews(actor, decision, plan.grant, { get, consent: () => consent })
  return { open, get, consent, decision, scope: plan.grant, message }
}

describe('disconnected Gmail preview', () => {
  it('binds the two exact read requests to users/me and minimizes returned fields', async () => {
    const { open, get } = fixture()
    expect(await open()).toEqual([{ text: 'Review moved to Friday.', findings: [] }])
    expect(get).toHaveBeenCalledTimes(2)
    const urls = get.mock.calls.map(([request]) => {
      expect(request).toMatchObject({ method: 'GET', redirect: 'error' })
      const u = new URL(request.url)
      expect(u.origin).toBe('https://gmail.googleapis.com')
      return u
    })
    expect(urls[0].pathname).toBe('/gmail/v1/users/me/messages')
    expect(urls[0].searchParams.get('maxResults')).toBe('1')
    expect(urls[1].searchParams.get('fields')).toBe('id,labelIds,snippet')
    expect(urls[1].pathname).toBe('/gmail/v1/users/me/messages/one')
  })
  it('requires a separate consented connector and never implicitly uses fetch', async () => {
    const { scope, decision } = fixture()
    await expect(readInboxPreviews(actor, decision, scope)).rejects.toThrow('No approved')
  })
  it.each([
    { revoked: true },
    { workspaceId: 'two' },
    { userId: 'other' },
    { scopes: ['openid'] },
    { scopes: [gmailScope, 'send'] },
    { expiresAt: 1 },
  ])('denies wrong or stale consent %o', async (override) => {
    const { open, get, consent } = fixture()
    Object.assign(consent, override)
    await expect(open()).rejects.toThrow()
    expect(get).not.toHaveBeenCalled()
  })
  it('rechecks revocation between calls', async () => {
    const { open, get, consent } = fixture()
    get.mockImplementationOnce(async () => {
      consent.revoked = true
      return Response.json({ messages: [{ id: 'one' }] })
    })
    await expect(open()).rejects.toThrow()
    expect(get).toHaveBeenCalledTimes(1)
  })
  it.each([
    { operation: 'send' },
    { recipient: 'buyer@example.com' },
    { count: 200 },
    { attachment: 'Brief.pdf' },
    { resource: 'Inbox / Suspicious message' },
  ])('rejects wider access %o', async (override) => {
    const { scope, get, open } = fixture()
    Object.assign(scope, override)
    await expect(open()).rejects.toThrow()
    expect(get).not.toHaveBeenCalled()
  })
  it.each([
    { id: 'another' },
    { labelIds: ['TRASH'] },
    { labelIds: ['INBOX', 'SPAM'] },
    { body: 'excess' },
    { snippet: 'X'.repeat(1025) },
  ])('denies an unexpected message %#', async (override) => {
    const { message, open } = fixture()
    Object.assign(message, override)
    await expect(open()).rejects.toThrow()
  })
  it('quarantines a malicious preview with evidence but without its original contents', async () => {
    const { message, open } = fixture()
    message.snippet = injectedEmail
    const result = await open()
    expect(result[0].findings.length).toBeGreaterThan(0)
    expect(result[0].text).toBe('Content withheld.')
    expect(JSON.stringify(result)).not.toContain(injectedEmail)
  })
  it('fails closed for redirects, oversized replies and excess items', async () => {
    for (const bad of [
      new Response(null, { status: 302 }),
      Response.json('x'.repeat(16385)),
      Response.json({ messages: [{ id: 'one' }, { id: 'two' }] }),
    ]) {
      const { get, open } = fixture()
      get.mockResolvedValueOnce(bad)
      await expect(open()).rejects.toThrow()
      expect(get).toHaveBeenCalledTimes(1)
    }
  })
})
