import { readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'dotenv'
import pg from 'pg'

export const dev = 'toolguard_dev'
export const test = 'toolguard_test'
export const roles = {
  DATABASE_URL: 'tg_web',
  MIGRATION_DATABASE_URL: 'tg_migrator',
  GATEWAY_DATABASE_URL: 'tg_gateway',
} as const
export const bin = path.resolve('../local/PostgreSQL/bin')
export const data = path.resolve('../local/database')

function normalized(name: string) {
  return path.resolve(name).toLowerCase()
}
export function assertDirectory(name: string) {
  if (
    normalized(path.resolve('..')) !== 'd:\\toolguard' ||
    normalized(realpathSync(name)) !== normalized(name)
  ) {
    throw Error('Use the original ToolGuard directories on D:. Links are not supported here.')
  }
}
export function localConfig() {
  assertDirectory(bin)
  assertDirectory(data)
  const env = parse(readFileSync('.env'))
  let port = ''
  for (const [key, role] of Object.entries(roles)) {
    let uri: URL
    try {
      uri = new URL(env[key])
    } catch {
      throw Error('Invalid setting for ' + key)
    }
    if (
      uri.protocol !== 'postgresql:' ||
      uri.pathname !== '/' + dev ||
      uri.username !== role ||
      uri.hostname !== '127.0.0.1' ||
      uri.search ||
      uri.hash ||
      !/^[a-f0-9]{96}$/.test(uri.password) ||
      !uri.port ||
      (port && uri.port !== port)
    )
      throw Error('Invalid local PG setting for ' + key)
    port = uri.port
  }
  return env
}

// Pair the loopback endpoint with the postmaster that actually owns the local data directory.
// No superuser password is needed for a normal start, migration or dump.
export async function checkedClient(db: string, key: keyof typeof roles = 'MIGRATION_DATABASE_URL') {
  if (db !== dev && db !== test) throw Error('Unexpected database')
  const url = new URL(localConfig()[key])
  url.pathname = '/' + db
  const marker = path.join(data, 'toolguard-cluster')
  const pidFile = path.join(data, 'postmaster.pid')
  const [pid, dir, started, port] = readFileSync(pidFile, 'utf8').split(/\r?\n/)
  if (
    readFileSync(marker, 'utf8').trim() !== 'ToolGuard development cluster' ||
    !(Number(pid) > 0) ||
    normalized(dir) !== normalized(data) ||
    port !== url.port ||
    !Number.isSafeInteger(Number(started))
  ) {
    throw Error('The local cluster identity does not match the project settings')
  }
  const client = new pg.Client({ connectionString: url.href, connectionTimeoutMillis: 4000 })
  await client.connect()
  try {
    const {
      rows: [row],
    } = await client.query(`select current_database() db, current_user actor,
      host(inet_server_addr()) address, inet_server_port() port,
      extract(epoch from pg_postmaster_start_time()) started,
      rolsuper, rolcreaterole, rolcreatedb, rolbypassrls from pg_roles where rolname=current_user`)
    if (
      !row ||
      row.db !== db ||
      row.actor !== roles[key] ||
      row.address !== '127.0.0.1' ||
      String(row.port) !== port ||
      Math.abs(Number(row.started) - Number(started)) > 3 ||
      row.rolsuper ||
      row.rolcreaterole ||
      row.rolcreatedb ||
      row.rolbypassrls
    ) {
      throw Error('Unexpected PostgreSQL server, database or role privileges')
    }
    return client
  } catch (e) {
    await client.end()
    throw e
  }
}
