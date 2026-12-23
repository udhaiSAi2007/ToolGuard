import { execFileSync } from 'node:child_process'
import { mkdirSync, renameSync, statSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { bin, localConfig, dev, checkedClient, assertDirectory } from './db-guard'

async function backup() {
  const folder = path.resolve('../local/backups')
  mkdirSync(folder, { recursive: true })
  assertDirectory(folder)
  const target = path.join(
    folder,
    'toolguard_dev-' + new Date().toISOString().slice(0, 10) + '-' + randomUUID() + '.dump',
  )
  const partial = target + '.partial'
  const connection = new URL(localConfig().MIGRATION_DATABASE_URL)
  const db = await checkedClient(dev)
  const opts = {
    windowsHide: true,
    encoding: 'utf8' as const,
    stdio: ['ignore', 'pipe', 'pipe'] as ['ignore', 'pipe', 'pipe'],
    env: {
      NODE_ENV: process.env.NODE_ENV || 'development',
      SystemRoot: process.env.SystemRoot,
      TEMP: path.resolve('../local/temporary'),
      TMP: path.resolve('../local/temporary'),
      PGCONNECT_TIMEOUT: '5',
    },
  }
  try {
    execFileSync(
      path.join(bin, 'pg_dump.exe'),
      [
        '--host=127.0.0.1',
        '--port=' + connection.port,
        '--username=tg_migrator',
        '--dbname=toolguard_dev',
        '--no-password',
        '--format=custom',
        '--file=' + partial,
      ],
      { ...opts, env: { ...opts.env, PGPASSWORD: connection.password } },
    )
    const restore = path.join(bin, 'pg_restore.exe')
    const manifest = execFileSync(restore, ['--list', partial], opts)
    if (
      !statSync(partial).size ||
      !['schema_migrations', 'workspaces', 'audit_logs'].every((name) => manifest.includes(name))
    ) {
      throw Error('Invalid database archive manifest.')
    }
    // Read every archive block while discarding output. No SQL is sent to a database.
    execFileSync(restore, ['--exit-on-error', '--file=NUL', partial], opts)
    renameSync(partial, target)
    console.info('Archive generated. Manifest and SQL extraction checked.', target)
  } finally {
    await db.end()
  }
}
backup().catch(() => {
  console.error(
    'Backup failed. Check the local PostgreSQL service, project permissions and available disk space. Do not use a partial archive.',
  )
  process.exitCode = 1
})
