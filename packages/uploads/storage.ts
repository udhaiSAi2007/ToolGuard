import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises'
import { hosted } from '../../apps/web/mode'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export const fileLimit = 2 * 1024 * 1024
export const maxAge = 60 * 60 * 1000
const supported = ['txt', 'json', 'csv', 'pdf', 'docx']
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const busy = new Set<string>()

export class UploadError extends Error {}
export interface UploadRecord {
  id: string
  name: string
  size: number
  format: string
  characters: number
  text: string
}
function home(owner: string) {
  if (!owner) throw new UploadError('Sign in or start a local demo first.')
  const root = resolve(process.env.UPLOAD_DIRECTORY || 'D:/ToolGuard/local/uploads')
  if (process.platform === 'win32' && !/^D:\\/i.test(root))
    throw new UploadError('Uploads require a private directory on D:.')
  return resolve(root, createHash('sha256').update(owner).digest('hex'))
}
function location(owner: string, id: string) {
  if (!uuid.test(id)) throw new UploadError('Invalid document reference.')
  return resolve(home(owner), id + '.json')
}

function parse(bytes: Buffer, format: string) {
  const root = hosted
    ? existsSync(resolve(process.cwd(), 'packages/uploads/extract.mjs'))
      ? process.cwd()
      : resolve(process.cwd(), '../..')
    : resolve(process.env.TOOLGUARD_APP || 'D:/ToolGuard/app')
  const worker = resolve(root, 'packages/uploads/extract.mjs')
  const limits = [
    '--preserve-symlinks',
    '--max-old-space-size=96',
    '--disallow-code-generation-from-strings',
    '--permission',
    '--allow-fs-read=' + resolve(root, 'node_modules'),
    '--allow-fs-read=' + worker,
  ]
  // PDF.js loads its local canvas dependency to provide Node's missing DOMMatrix.
  if (format === 'pdf') limits.push('--allow-addons')
  return new Promise<string>((done, reject) => {
    const child = execFile(
      process.execPath,
      [...limits, worker, format],
      {
        windowsHide: true,
        timeout: 10_000,
        maxBuffer: 1_200_000,
        cwd: root,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          SystemRoot: process.env.SystemRoot,
          TEMP: process.env.TEMP,
          TMP: process.env.TMP,
          DISABLE_SYSTEM_FONTS_LOAD: '1',
        },
      },
      (error, stdout) => {
        if (!error) {
          try {
            const { text } = JSON.parse(stdout)
            if (typeof text === 'string' && text.length > 0 && text.length <= 200_000) return done(text)
          } catch {
            /* Untrusted or incomplete output */
          }
        }
        reject(
          new UploadError(
            'No supported text found. Use a valid, unencrypted file with up to 200,000 characters and 50 PDF pages.',
          ),
        )
      },
    )
    child.stdin?.on('error', () => {
      /* The exit handler reports early exits. */
    })
    child.stdin?.end(bytes)
  })
}

async function cleanup(owner: string, all: boolean) {
  let count = 0
  const dir = home(owner)
  const entries = await readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  for (const file of entries) {
    if (!file.isFile() || !file.name.endsWith('.json') || !uuid.test(file.name.slice(0, -5))) continue
    const path = resolve(dir, file.name)
    if (all || (await stat(path)).mtimeMs + maxAge <= Date.now()) await unlink(path)
    else count++
  }
  return count
}

export async function clearUploads(owner: string) {
  if (hosted) {
    const { pool } = await import('../../apps/web/auth')
    await pool.query('delete from toolguard.uploads where owner=$1', [owner])
    return
  }
  await cleanup(owner, true)
}

export async function removeUpload(owner: string, id: string) {
  if (hosted) {
    if (!uuid.test(id)) throw new UploadError('Invalid document reference.')
    const { pool } = await import('../../apps/web/auth')
    await pool.query('delete from toolguard.uploads where id=$1 and owner=$2', [id, owner])
    return
  }
  await unlink(location(owner, id)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error
  })
}

export async function readUpload(owner: string, id: string): Promise<UploadRecord> {
  if (hosted) {
    if (!uuid.test(id)) throw new UploadError('Invalid document reference.')
    const { pool } = await import('../../apps/web/auth')
    const rows = await pool.query<{ record: UploadRecord }>(
      'select record from toolguard.uploads where id=$1 and owner=$2 and expires_at>now()',
      [id, owner],
    )
    if (!rows.rows[0]) throw new UploadError('Document unavailable or expired. Please attach it again.')
    return rows.rows[0].record
  }
  const path = location(owner, id)
  try {
    const meta = await stat(path)
    if (meta.mtimeMs + maxAge <= Date.now()) {
      await removeUpload(owner, id)
      throw new UploadError()
    }
    const upload: UploadRecord = JSON.parse(await readFile(path, 'utf8'))
    if (upload.id !== id || typeof upload.text !== 'string' || upload.characters !== upload.text.length)
      throw new UploadError()
    return upload
  } catch {
    throw new UploadError('Document unavailable or expired. Please attach it again.')
  }
}

export async function saveUpload(owner: string, name: string, bytes: Buffer): Promise<UploadRecord> {
  const format = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  if (
    !name.trim() ||
    name.length > 120 ||
    /[/\\:\p{C}]/u.test(name) ||
    name.lastIndexOf('.') < 1 ||
    !supported.includes(format)
  ) {
    throw new UploadError('Select a TXT, PDF, DOCX, CSV or JSON file with a short, valid name.')
  }
  if (bytes.length < 1 || bytes.length > fileLimit)
    throw new UploadError('Choose a nonempty file up to 2 MiB.')
  if (busy.has(owner) || busy.size >= 3)
    throw new UploadError('Inspection is busy. Please try again shortly.')
  busy.add(owner)
  try {
    if (hosted) {
      const { checkRate } = await import('../../apps/web/auth')
      if (!(await checkRate('upload', owner, 12, 60))) throw new UploadError('Too many files. Wait a minute.')
    }
    if (!hosted && (await cleanup(owner, false)) >= 12)
      throw new UploadError('Remove an attachment or wait for existing uploads to expire.')
    const text = await parse(bytes, format)
    const id = randomUUID()
    const record: UploadRecord = { id, name, size: bytes.length, format, characters: text.length, text }
    if (hosted) {
      const { pool } = await import('../../apps/web/auth')
      const db = await pool.connect()
      try {
        await db.query('begin')
        await db.query('delete from toolguard.uploads where expires_at<=now()')
        await db.query('select workspace_id from toolguard.workspace_members where user_id=$1 for update', [
          owner,
        ])
        const result = await db.query(
          'insert into toolguard.uploads(id,owner,record) select $1,$2,$3 where (select count(*) from toolguard.uploads where owner=$2)<12',
          [id, owner, record],
        )
        if (!result.rowCount)
          throw new UploadError('Remove an attachment or wait for existing uploads to expire.')
        await db.query('commit')
        return record
      } catch (e) {
        await db.query('rollback')
        throw e
      } finally {
        db.release()
      }
    }
    await mkdir(home(owner), { recursive: true, mode: 0o700 })
    await writeFile(location(owner, id), JSON.stringify(record), { flag: 'wx', mode: 0o600 })
    return record
  } finally {
    busy.delete(owner)
  }
}
