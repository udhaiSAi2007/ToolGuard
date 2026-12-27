import { sql } from 'drizzle-orm'
import sharp from 'sharp'
import { currentUser, db, checkRate, schema } from '../../../auth'
import { validOrigin } from '../../../session'

const fail = (status: number) =>
  Response.json({ error: 'Choose a single PNG or JPEG up to 1 MiB and 8 megapixels.' }, { status })
async function save(r: Request) {
  if (!(await validOrigin(r))) return fail(403)
  const user = await currentUser(r.headers)
  if (!user) return fail(401)
  if (!(await checkRate('profile-photo', user.id, 12, 60))) return fail(429)
  let photo: string | null = null
  if (r.method === 'POST') {
    const limit = 1024 * 1024
    const size = Number(r.headers.get('content-length'))
    if (!Number.isSafeInteger(size) || size < 12 || size > limit) return fail(413)
    const data = Buffer.from(await r.arrayBuffer())
    if (data.length !== size) return fail(400)
    const mime = r.headers.get('content-type')
    const png = data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    const jpg = data[0] === 255 && data[1] === 216 && data[2] === 255
    if (!((png && mime === 'image/png') || (jpg && mime === 'image/jpeg'))) return fail(415)
    try {
      const photoPipeline = sharp(data, { limitInputPixels: 8_000_000, failOn: 'warning', pages: 1 })
      const metadata = await photoPipeline.metadata()
      if (!['jpeg', 'png'].includes(metadata.format) || (metadata.pages ?? 1) !== 1) return fail(415)
      const small = await photoPipeline
        .rotate()
        .resize(96, 96, { fit: 'cover' })
        .webp({ quality: 86 })
        .toBuffer()
      photo = 'data:image/webp;base64,' + small.toString('base64')
    } catch {
      return fail(422)
    }
  }
  await db.execute(
    sql`update ${schema}"user" set image=${photo}, "updatedAt"=now() where id=${user.id} and "emailVerified" and account_status='active'`,
  )
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
export { save as POST, save as DELETE }
