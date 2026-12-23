import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import net from 'node:net'
import pg from 'pg'
import { parse } from 'dotenv'

import { bin, data, dev, test, roles, localConfig, checkedClient, assertDirectory } from './db-guard'

const master = path.resolve('../local/postgres-admin.secret')
const logs = path.resolve('../local/logs/postgresql.log')
const envFile = path.resolve('.env')
const schemaDir = path.resolve('packages/database/migrations')
const secret = () => crypto.randomBytes(48).toString('hex')
function run(tool: string, args: string[], input?: string) {
  return execFileSync(path.join(bin, tool + '.exe'), args, {
    windowsHide: true,
    input,
    encoding: 'utf8',
    stdio: args.includes('start') ? 'ignore' : ['pipe', 'pipe', 'pipe'],
  })
}
function running() {
  try {
    return run('pg_ctl', ['-D', data, 'status']).includes('PID')
  } catch {
    return false
  }
}
function start() {
  assertDirectory(data)
  assertDirectory(bin)
  if (!fs.existsSync(path.join(data, 'toolguard-cluster')))
    throw Error('No managed cluster found. Run bootstrap only on a new setup.')
  if (fs.existsSync(path.join(data, 'postmaster.pid'))) {
    try {
      run('pg_isready', [
        '-h',
        '127.0.0.1',
        '-p',
        new URL(localConfig().DATABASE_URL).port,
        '-U',
        'tg_web',
        '-d',
        dev,
        '-t',
        '2',
      ])
      return
    } catch {
      /* Inspect the managed PG status below. */
    }
  }
  if (!running()) run('pg_ctl', ['-D', data, '-l', logs, '-t', '30', '-w', 'start'])
}
async function availablePort() {
  for (let port = 5432; port < 5450; port++) {
    if (
      await new Promise<boolean>((resolve) => {
        const server = net.createServer().once('error', () => resolve(false))
        server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
      })
    )
      return port
  }
  throw Error('Could not find an available development port')
}
async function bootstrap() {
  fs.mkdirSync(data, { recursive: true })
  assertDirectory(data)
  assertDirectory(bin)
  if (fs.existsSync(envFile) || fs.existsSync(master) || fs.readdirSync(data).length)
    throw Error('Bootstrap refused for existing settings, key or data. Never overwrite an existing cluster.')
  const port = await availablePort()
  const pw = secret()
  const env = parse(fs.readFileSync('.env.example'))
  env.GATEWAY_SECRET = secret()
  env.BETTER_AUTH_SECRET = secret()
  env.APP_MODE = 'local'
  for (const [key, role] of Object.entries(roles))
    env[key] = 'postgresql://' + role + ':' + secret() + '@127.0.0.1:' + port + '/' + dev
  fs.writeFileSync(master, pw, { flag: 'wx', mode: 0o600 })
  run('initdb', [
    '-D',
    data,
    '--username=postgres',
    '--pwfile=' + master,
    '--auth=scram-sha-256',
    '--locale=C',
    '--encoding=UTF8',
  ])
  fs.appendFileSync(
    path.join(data, 'postgresql.conf'),
    "\nlisten_addresses='127.0.0.1'\ntimezone='UTC'\nlog_min_error_statement=panic\nlog_parameter_max_length_on_error=0\nport=" +
      port +
      '\n',
  )
  fs.writeFileSync(path.join(data, 'toolguard-cluster'), 'ToolGuard development cluster\n', { flag: 'wx' })
  fs.writeFileSync(
    envFile,
    Object.entries(env)
      .map(([k, v]) => k + '=' + v)
      .join('\n') + '\n',
    { flag: 'wx', mode: 0o600 },
  )
  start()
  await provision()
}
async function provision() {
  const env = localConfig()
  const admin = {
    host: '127.0.0.1',
    port: Number(new URL(env.DATABASE_URL).port),
    user: 'postgres',
    password: fs.readFileSync(master, 'utf8').trim(),
    database: 'postgres',
  }
  const client = new pg.Client(admin)
  await client.connect()
  try {
    const row = (await client.query('show data_directory')).rows[0]
    if (path.resolve(row.data_directory).toLowerCase() !== data.toLowerCase())
      throw Error('Unexpected PostgreSQL data directory')
    console.info('PostgreSQL data', data, 'on 127.0.0.1', admin.port)
    for (const [key, role] of Object.entries(roles)) {
      if (!(await client.query('select 1 from pg_roles where rolname=$1', [role])).rowCount) {
        const pw = new URL(env[key]).password
        await client.query(
          'create role ' +
            role +
            " login nosuperuser nocreatedb nocreaterole noinherit nobypassrls password '" +
            pw +
            "'",
        )
      }
    }
    for (const db of [dev, test]) {
      if (!(await client.query('select 1 from pg_database where datname=$1', [db])).rowCount) {
        await client.query('create database ' + db + ' owner tg_migrator')
        await client.query('revoke all on database ' + db + ' from public')
        await client.query('grant connect on database ' + db + ' to tg_web,tg_gateway')
      }
    }
  } finally {
    await client.end()
  }
}
async function migrate(db: string, seed = false) {
  const client = await checkedClient(db)
  try {
    await client.query('BEGIN')
    await client.query('select pg_advisory_xact_lock(473418)')
    await client.query(
      'create table if not exists schema_migrations(name text primary key,digest text not null,applied_at timestamptz not null default now())',
    )
    const files = fs
      .readdirSync(schemaDir)
      .filter((f) => /^\d+_.*\.sql$/.test(f))
      .sort()
    const ledger = await client.query('select name from schema_migrations')
    if (!files.length || ledger.rows.some((row) => !files.includes(row.name)))
      throw Error('Missing project migrations. Restore original SQL files before continuing.')
    for (const name of files) {
      const ddl = fs.readFileSync(path.join(schemaDir, name), 'utf8').replaceAll('\r\n', '\n')
      const digest = crypto.createHash('sha256').update(ddl).digest('hex')
      const old = (await client.query('select digest from schema_migrations where name=$1', [name])).rows[0]
      if (old && old.digest !== digest) throw Error('Modified migration ' + name)
      if (old) continue
      await client.query(ddl)
      await client.query('insert into schema_migrations(name,digest) values($1,$2)', [name, digest])
    }
    if (seed) await client.query(fs.readFileSync(path.resolve('packages/database/seed.sql'), 'utf8'))
    await client.query('commit')
    console.info(db, files.length, 'migrations verified', seed ? '• synthetic catalog loaded' : '')
  } finally {
    await client.end()
  }
}
try {
  switch (process.argv[2]) {
    case 'start':
      start()
      await (await checkedClient(dev, 'DATABASE_URL')).end()
      console.info('ToolGuard PostgreSQL is running')
      break
    case 'stop':
      if (fs.existsSync(path.join(data, 'toolguard-cluster')) && running())
        run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'])
      break
    case 'bootstrap':
      await bootstrap()
      break
    case 'check':
      for (const db of [dev, test]) {
        for (const key of Object.keys(roles) as (keyof typeof roles)[]) {
          const conn = await checkedClient(db, key)
          await conn.end()
        }
        console.info(db, 'verified local database and three restricted roles under', data)
      }
      break
    case 'provision':
      start()
      await provision()
      break
    case 'migrate':
      await migrate(dev)
      await migrate(test)
      break
    case 'seed':
      await migrate(dev, true)
      break
    default:
      throw Error('Expected bootstrap, provision, start, check, migrate, seed or stop')
  }
} catch (error) {
  const e = error as Error & { stderr?: Buffer; code?: string }
  console.error(
    'PostgreSQL command failed',
    e.code || '',
    e.stderr?.toString().slice(0, 800) || e.message.replace(/postgresql:\/\/[^\s]*/g, '[connection]'),
  )
  process.exitCode = 1
}
