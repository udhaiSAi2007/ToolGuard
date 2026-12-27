import type { Pool } from 'pg'
import { envelope, Refusal, requireValid } from '../../packages/security/contracts'
import { initialize, publicView, run, type PrivateState } from '../gateway/service'

// The actor and inference result come from the server. Only command is untrusted.
export async function hostedDispatch(pool: Pool, input: unknown) {
  const parsed = envelope.safeParse(input)
  requireValid(parsed.success && !parsed.data.actor.demo, 'Invalid or unsupported gateway command.')
  const { actor, command, local } = parsed.data
  const client = await pool.connect()
  let denied: Refusal | undefined
  try {
    await client.query('begin')
    const args = [actor.workspaceId, actor.id]
    const row = await client.query<{ state: PrivateState | null }>(
      `
      select m.state from toolguard.workspace_members m join toolguard."user" u on u.id=m.user_id
      where m.workspace_id=$1 and m.user_id=$2 and m.role_name='owner'
      and u.account_status='active' and u."emailVerified" for update of m`,
      args,
    )
    requireValid(row.rowCount === 1, 'Sign in required', 401)
    const before = command.type === 'state' ? JSON.stringify(row.rows[0].state) : undefined
    const state = row.rows[0].state ?? initialize(actor)
    try {
      run(state, actor, command, Date.now(), local)
    } catch (e) {
      if (!(e instanceof Refusal)) throw e
      denied = e
    }
    const data = JSON.stringify(state)
    requireValid(Buffer.byteLength(data) < 3_800_000, 'Workspace is full. Clear old chats.', 413)
    if (data !== before)
      await client.query(
        'update toolguard.workspace_members set state=$3 where workspace_id=$1 and user_id=$2',
        [...args, data],
      )
    await client.query('commit')
    if (denied) throw denied
    return publicView(state)
  } catch (e) {
    if (!denied || e !== denied) await client.query('rollback')
    throw e
  } finally {
    client.release()
  }
}
