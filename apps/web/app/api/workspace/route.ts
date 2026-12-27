import { hosted } from '../../../mode'
import { Refusal } from '../../../../../packages/security/contracts'
import { previewPolicy } from '../../../../../packages/security/preview'
import { actor, dispatch, validOrigin, issue } from '../../../session'
import { clearUploads } from '../../../../../packages/uploads/storage'
export async function POST(r: Request) {
  if (!(await validOrigin(r)) || !r.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({ error: 'Invalid origin or type' }, { status: 403 })
  try {
    const n = Number(r.headers.get('content-length'))
    if (!Number.isSafeInteger(n) || n < 1 || n > 50000)
      return Response.json({ error: 'Request size not supported' }, { status: 413 })
    const body = await r.text()
    if (body.length > 50000) throw Error('Request too large')
    const command = JSON.parse(body)
    if (hosted && ['demo', 'exit'].includes(command.type))
      return Response.json({ error: 'Use the browser demo.' }, { status: 403 })
    const user = await actor(r)
    if (command.type === 'demo') return user?.demo ? Response.json({ ok: true }) : issue()
    if (command.type === 'exit') {
      if (user?.demo) await clearUploads(user.id)
      return issue(true)
    }
    if (!user) return Response.json({ error: 'Sign in required' }, { status: 401 })
    if (command.type === 'me') return Response.json(user)
    if (command.type === 'previewPolicy') {
      const state = await dispatch(r, { type: 'state' })
      return Response.json(previewPolicy(state, user, command.policy), {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }
    return Response.json(await dispatch(r, command))
  } catch (e) {
    if (hosted)
      return Response.json(
        { error: e instanceof Refusal ? e.message : 'Workspace unavailable. Please try again.' },
        { status: e instanceof Refusal ? e.status : 503 },
      )
    const message = e instanceof Error ? e.message : ''
    return Response.json(
      {
        error:
          /^[\w .,!():-]{1,135}$/.test(message) &&
          !/(postgres|query|password|auth_secret|select |connect |column )/i.test(message)
            ? message
            : 'Action unavailable. Check local services.',
      },
      { status: 400 },
    )
  }
}
