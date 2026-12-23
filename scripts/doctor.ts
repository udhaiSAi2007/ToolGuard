import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { assertDirectory, localConfig, roles } from './db-guard'

let issues = 0
function check(name: string, predicate: () => boolean) {
  let ok = false
  try {
    ok = predicate()
  } catch {
    /* Do not print configuration values or parser errors. */
  }
  if (!ok) issues++
  console.log(ok ? '[ok]' : '[check]', name)
}

const env = process.env
const dirs = [
  '.',
  '../local',
  '../local/temporary',
  '../local/cache/pw',
  '../local/reports',
  '../local/database',
  '../local/uploads',
  '../local/mail',
  '../local/backups',
  '../local/logs',
]
check(
  'Node supports the document worker permission model',
  () =>
    Number(process.versions.node.split('.')[0]) >= 24 &&
    process.allowedNodeEnvironmentFlags.has('--permission'),
)
check('Project and private runtime under D:/ToolGuard', () => {
  for (const d of dirs) assertDirectory(d)
  return path.resolve('.').toLowerCase() === 'd:\\toolguard\\app'
})
check('Next, gateway, parser and TypeScript runner', () =>
  [
    'node_modules/next/dist/bin/next',
    'node_modules/tsx/dist/cli.mjs',
    'apps/gateway/index.ts',
    'packages/uploads/extract.mjs',
  ].every((f) => existsSync(f)),
)
check(
  'Managed PostgreSQL binaries, cluster and migrations',
  () =>
    [
      '../local/PostgreSQL/bin/pg_ctl.exe',
      '../local/database/toolguard-cluster',
      '../local/database/PG_VERSION',
    ].every((f) => existsSync(f)) &&
    readdirSync('packages/database/migrations').filter((f) => f.endsWith('.sql')).length >= 3,
)
check('PostgreSQL loopback URLs and distinct project roles', () => {
  const current = localConfig()
  return Object.keys(roles).every((key) => current[key] === env[key])
})
check(
  'Distinct server credentials and local account origin',
  () =>
    !!env.GATEWAY_SECRET &&
    env.GATEWAY_SECRET.length >= 32 &&
    !!env.BETTER_AUTH_SECRET &&
    env.BETTER_AUTH_SECRET.length >= 32 &&
    env.GATEWAY_SECRET !== env.BETTER_AUTH_SECRET &&
    env.BETTER_AUTH_URL === 'http://127.0.0.1:3000',
)
check(
  'Scripted default, simulated tools and local Mailpit',
  () =>
    existsSync('../local/mail/bin/mailpit.exe') &&
    env.MODEL_PROVIDER === 'demo' &&
    env.LIVE_TOOLS_ENABLED === 'false' &&
    env.SMTP_ALLOW_EXTERNAL === 'false' &&
    env.SMTP_HOST === '127.0.0.1' &&
    env.SMTP_PORT === '1025',
)
check('Private upload, log and backup paths', () =>
  [
    ['UPLOAD_DIRECTORY', 'uploads'],
    ['LOG_DIRECTORY', 'logs'],
    ['BACKUP_DIRECTORY', 'backups'],
  ].every(
    ([key, dir]) =>
      !!env[key] && path.resolve(env[key]!).toLowerCase() === path.resolve('../local', dir).toLowerCase(),
  ),
)
check('Playwright Chromium build on D', () => {
  const browsers = JSON.parse(readFileSync('node_modules/playwright-core/browsers.json', 'utf8'))
    .browsers as { name: string; revision: string }[]
  const rev = browsers.find((b) => b.name === 'chromium-headless-shell')?.revision
  return (
    !!rev &&
    readdirSync(path.resolve('../local/cache/pw/chromium_headless_shell-' + rev), {
      recursive: true,
      encoding: 'utf8',
    }).some((f) => /headless[_-]shell\.exe$/.test(f))
  )
})
console.log(
  issues
    ? issues + ' checks need attention. See docs/TROUBLESHOOTING.md.'
    : 'Local prerequisites verified. Service connectivity is checked separately.',
)
process.exitCode = issues ? 1 : 0
