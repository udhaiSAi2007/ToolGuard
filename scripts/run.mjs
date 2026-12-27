import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, watchFile, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { config } from 'dotenv'
const mode = process.argv[2],
  env = process.env
const dir = path.resolve('../local')
if (process.platform === 'win32' && path.resolve('.').toLowerCase() !== 'd:\\toolguard\\app') {
  console.error('Use the project directory D:/ToolGuard/app.')
  process.exit(1)
}
if (!['doctor', 'demo', 'dev', 'start', 'stop', 'e2e', 'build'].includes(mode)) {
  console.error('Choose a documented ToolGuard command.')
  process.exit(1)
}
for (const p of ['cache/pw', 'temporary', 'database', 'reports', 'logs', 'mail', 'backups', 'uploads'])
  mkdirSync(path.join(dir, p), { recursive: true })
env.TEMP = env.TMP = path.join(dir, 'temporary')
env.NEXT_TELEMETRY_DISABLED = '1'
env.PLAYWRIGHT_BROWSERS_PATH = path.join(dir, 'cache', 'pw')
config({ quiet: true })
const tsx = 'node_modules/tsx/dist/cli.mjs',
  next = 'node_modules/next/dist/bin/next'
const isolated = mode === 'e2e'

if (isolated) {
  env.TOOLGUARD_E2E = '1'
  for (const key of ['DATABASE_URL', 'GATEWAY_DATABASE_URL', 'MIGRATION_DATABASE_URL']) {
    const url = new URL(env[key])
    if (
      url.hostname !== '127.0.0.1' ||
      url.pathname !== '/toolguard_dev' ||
      url.search ||
      url.protocol !== 'postgresql:'
    )
      throw Error('Use the managed local development configuration')
    url.pathname = '/toolguard_test'
    env[key] = url.href
  }
  Object.assign(env, {
    APP_MODE: 'development',
    GATEWAY_SECRET: randomBytes(48).toString('hex'),
    BETTER_AUTH_SECRET: randomBytes(48).toString('hex'),
    BETTER_AUTH_URL: 'http://127.0.0.1:3002',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: '1025',
    SMTP_ALLOW_EXTERNAL: 'false',
    SMTP_PASSWORD: '',
    SMTP_USER: '',
    GOOGLE_CLIENT_ID: '',
    GOOGLE_CLIENT_SECRET: '',
    OPENAI_API_KEY: '',
    MODEL_PROVIDER: 'demo',
    UPLOAD_DIRECTORY: path.join(dir, 'temporary', 'test-uploads'),
  })
} else if (mode !== 'e2e') delete env.TOOLGUARD_E2E
if (mode === 'demo') {
  env.APP_MODE = 'demo'
  env.GATEWAY_SECRET = randomBytes(48).toString('hex')
}
if (mode === 'start' || mode === 'dev') env.APP_MODE = 'development'
env.LIVE_TOOLS_ENABLED = 'false'
env.TOOLGUARD_OLLAMA = 'off'
if (
  ['start', 'demo', 'dev'].includes(mode) &&
  process.platform === 'win32' &&
  existsSync(path.join(dir, 'ollama', 'ollama.exe'))
) {
  // Never forward database, login or email secrets to a model process.
  const keys = [
    'SystemRoot',
    'windir',
    'ComSpec',
    'USERPROFILE',
    'ProgramFiles',
    'ProgramData',
    'LOCALAPPDATA',
    'APPDATA',
    'TEMP',
    'TMP',
    'SystemDrive',
    'OS',
    'PROCESSOR_ARCHITECTURE',
    'NUMBER_OF_PROCESSORS',
  ]
  const host = path.join(env.SystemRoot, 'System32')
  const minimal = Object.fromEntries(keys.filter((k) => env[k]).map((k) => [k, env[k]]))
  minimal.PATHEXT = '.COM;.EXE;.BAT;.CMD'
  minimal.Path = host + ';' + path.join(host, 'WindowsPowerShell', 'v1.0')
  const ai = spawnSync(
    path.join(host, 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-File', 'scripts/ollama.ps1'],
    {
      windowsHide: true,
      env: minimal,
      timeout: 45000,
      stdio: 'inherit',
    },
  )
  if (ai.status === 0) env.TOOLGUARD_OLLAMA = 'ready'
  else
    console.warn(
      'Local AI unavailable. Check npm run ai:start and restart ToolGuard. Demo remains selectable.',
    )
}
const children = new Set()
function run(...args) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', windowsHide: true })
  children.add(child)
  return new Promise((resolve) =>
    child.once('exit', (code) => {
      children.delete(child)
      resolve(code ?? 1)
    }),
  )
}
function stop(code) {
  for (const p of children) p.kill()
  process.exit(code)
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
if (mode === 'doctor') stop(await run('--import', 'tsx', 'scripts/doctor.ts'))
// Only the launchers for this installation watch the signal. The launcher
// terminates its own child handles, without selecting processes by name or port.
const stopSignal = path.join(dir, 'temporary', 'toolguard-stop')
if (mode === 'stop') {
  writeFileSync(stopSignal, String(Date.now()), { mode: 0o600 })
  console.log('Stop requested for the local ToolGuard app. PostgreSQL and Mailpit are managed separately.')
  process.exit(0)
}
if (['start', 'demo', 'dev'].includes(mode)) {
  const started = Date.now()
  watchFile(stopSignal, { interval: 350, persistent: false }, (stat) => {
    if (stat.mtimeMs >= started) stop(0)
  })
}
if (mode === 'build' && env.VERCEL === '1') await (await import('./production.mjs')).prepareProduction()
if (mode === 'build') stop(await run(next, 'build', 'apps/web', '--webpack'))
if (mode === 'e2e') {
  if (!existsSync('apps/web/.next/BUILD_ID')) stopWithMessage('Run npm run build before browser tests.')
  // Direct child handles avoid the Windows process-tree cleanup race in a command-shell server.
  run('--import', 'tsx', 'apps/gateway/index.ts').then(stop)
  run(next, 'start', 'apps/web', '-H', '127.0.0.1', '-p', '3002').then(stop)
  const until = Date.now() + 60000
  let ok = false
  while (Date.now() < until) {
    try {
      const r = await fetch('http://127.0.0.1:3002/api/auth/config', {
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
      })
      const g = await fetch('http://127.0.0.1:3102/health', { signal: AbortSignal.timeout(2000) })
      if ((await r.json()).testMode === true && g.ok) {
        ok = true
        break
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!ok) stopWithMessage('The isolated ToolGuard test environment could not start.')
  stop(await run('node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(3)))
}
function stopWithMessage(message) {
  console.error(message)
  stop(1)
}
if (mode === 'dev') {
  for (const args of [
    ['db', 'start'],
    ['db', 'migrate'],
    ['mail', 'start'],
  ])
    if (await run(tsx, 'scripts/' + args[0] + '.ts', args[1])) stop(1)
}
if (!env.GATEWAY_SECRET) throw Error('Run database bootstrap or use npm run dev:demo')
const gw = run('--import', 'tsx', 'apps/gateway/index.ts')
gw.then(stop)
await new Promise((resolve) => setTimeout(resolve, 800))
stop(
  await run(
    next,
    mode === 'start' || isolated ? 'start' : 'dev',
    'apps/web',
    ...(mode === 'start' || isolated ? [] : ['--webpack']),
    '-H',
    '127.0.0.1',
    '-p',
    isolated ? '3002' : '3000',
  ),
)
