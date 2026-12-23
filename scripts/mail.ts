import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import net from 'node:net'

const dir = path.resolve('../local/mail')
const exe = path.join(dir, 'bin/mailpit.exe')
const idFile = path.join(dir, 'mailpit.pid')
const pid = fs.existsSync(idFile) ? Number(fs.readFileSync(idFile, 'utf8')) : 0
function owns(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return false
  try {
    const result = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', '(Get-Process -Id ' + id + ' -ErrorAction Stop).Path'],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
    )
    return result.toString().trim().toLowerCase() === exe.toLowerCase()
  } catch {
    return false
  }
}
async function available(port: number) {
  return new Promise<boolean>((resolve) => {
    const test = net.createServer()
    test.once('error', () => resolve(false))
    test.listen(port, '127.0.0.1', () => test.close(() => resolve(true)))
  })
}
if (process.argv[2] === 'stop') {
  if (owns(pid)) process.kill(pid)
  else console.info('No managed Mailpit process to stop.')
} else {
  const alive =
    pid > 0 &&
    (await fetch('http://127.0.0.1:8025/api/v1/info', { signal: AbortSignal.timeout(1800) })
      .then((r) => r.ok)
      .catch(() => false))
  if (!alive && !owns(pid)) {
    if (!(await available(8025)) || !(await available(1025)))
      throw Error('Mailpit ports busy. Check the local process before restarting.')
    const child = spawn(
      exe,
      [
        '--listen',
        '127.0.0.1:8025',
        '--smtp',
        '127.0.0.1:1025',
        '--database',
        path.join(dir, 'inbox.db'),
        '--smtp-disable-rdns',
        '--disable-version-check',
        '--quiet',
        '--max',
        '300',
        '--log-file',
        path.resolve('../local/logs/mailpit.log'),
      ],
      {
        windowsHide: true,
        detached: true,
        stdio: 'ignore',
        cwd: dir,
        env: {
          NODE_ENV: process.env.NODE_ENV || 'development',
          SystemRoot: process.env.SystemRoot,
          PATH: process.env.PATH,
          Temp: path.resolve('../local/temporary'),
          TMP: path.resolve('../local/temporary'),
        },
      },
    )
    child.unref()
    if (!child.pid) throw Error('Could not start Mailpit. Check installation.')
    fs.writeFileSync(idFile, String(child.pid))
    await wait(800)
    if (child.exitCode !== null || (await available(1025))) throw Error('Mailpit startup failed.')
  }
  const check = await fetch('http://127.0.0.1:8025/readyz', { signal: AbortSignal.timeout(3000) })
  if (!check.ok) throw Error('Mailpit not ready')
  console.info('Mailpit local capture only • http://127.0.0.1:8025')
}
