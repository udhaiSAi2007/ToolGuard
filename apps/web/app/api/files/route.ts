import { actor, validOrigin } from '../../../session'
import { fileLimit, saveUpload, removeUpload, UploadError } from '../../../../../packages/uploads/storage'
import { inspect } from '../../../../../packages/security/inspect'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'private, no-store' }
const deny = () => Response.json({ error: 'Reopen your workspace to upload files.' }, { status: 403, headers })

// Binary input avoids a multipart parser allocating an unbounded request body.
export async function POST(request: Request) {
  if (!(await validOrigin(request))) return deny()
  const session = await actor(request)
  if (!session) return deny()
  const length = Number(request.headers.get('content-length'))
  if (!Number.isSafeInteger(length) || !request.body || length < 1 || length > fileLimit)
    return Response.json({ error: 'Choose a nonempty file up to 2 MiB.' }, { status: 413, headers })
  if (request.headers.get('content-type') !== 'application/octet-stream')
    return Response.json({ error: 'Expected a binary file.' }, { status: 415, headers })
  try {
    const name = decodeURIComponent(request.headers.get('x-file-name') || '')
    const reader = request.body.getReader()
    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > length) {
        await reader.cancel()
        throw new UploadError('File exceeds declared size.')
      }
      chunks.push(value)
    }
    if (size !== length) throw new UploadError('Incomplete upload. Please try again.')
    const record = await saveUpload(session.id, name, Buffer.concat(chunks, size))
    const findings = inspect(record.text, 'document', record.id)
    return Response.json({ ...record, findings }, { status: 201, headers })
  } catch (error) {
    return Response.json(
      { error: error instanceof UploadError ? error.message : 'Document inspection failed.' },
      { status: 422, headers },
    )
  }
}

export async function DELETE(request: Request) {
  if (!(await validOrigin(request))) return deny()
  const session = await actor(request)
  if (!session) return deny()
  try {
    await removeUpload(session.id, new URL(request.url).searchParams.get('id') || '')
    return new Response(null, { status: 204, headers })
  } catch {
    return Response.json({ error: 'Could not remove document.' }, { status: 400, headers })
  }
}
