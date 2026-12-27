import { hosted } from '../../../../mode'
import { gatewayModel } from '../../../../../../packages/core/models'
import { actor, validOrigin } from '../../../../session'
import { modelStatus } from '../../../../../gateway/ollama'

export async function POST(req: Request) {
  if (!(await validOrigin(req)) || !(await actor(req)))
    return Response.json({ error: 'Sign in required' }, { status: 403 })
  return Response.json(hosted ? { installed: [gatewayModel], online: true } : await modelStatus(), {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
