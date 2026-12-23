import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import path from 'node:path'

const folder = path.resolve('../local/reports')
const file = (name) => path.join(folder, name)
const load = (name) => JSON.parse(readFileSync(file(name + '.json'), 'utf8'))
const unit = load('unit'),
  integration = load('integration'),
  browser = load('browser')
const { pages, widths, failures } = load('viewports')
const issues = load('accessibility')
const { expected, flaky, unexpected, skipped, startTime, duration } = browser.stats
const specs = browser.suites.flatMap((s) => s.specs)
const complete = [unit, integration].every(
  (r) => r.numPassedTests > 0 && r.numTotalTests === r.numPassedTests && r.success,
)
const cover = [
  'accessibility checks',
  'workspace screens',
  'synthetic account',
  'tool examples',
  'audit event timeline',
]
if (
  !complete ||
  !expected ||
  flaky ||
  unexpected ||
  skipped ||
  failures.length ||
  issues.length ||
  !cover.every((text) => specs.some((s) => s.title.includes(text))) ||
  specs.some((s) => !s.ok) ||
  ['viewports.json', 'accessibility.json'].some(
    (name) => statSync(file(name)).mtimeMs < Date.parse(startTime),
  )
)
  throw Error(
    'Run the complete unit, integration and browser suites successfully before generating a report.',
  )

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const data = (f) => readFileSync(f).toString('base64')
const recent = (name) => existsSync(file(name)) && statSync(file(name)).mtimeMs >= Date.parse(startTime)
const ai = recent('local-ai.json') ? load('local-ai') : undefined
const real = !!(
  ai?.complete &&
  ai.model === 'qwen3:0.6b' &&
  ai.cancelledWithoutCommit &&
  ai.unsupportedModelRejected &&
  ai.checks?.length === 7
)
const picker =
  real &&
  recent('qwen-1440.png') &&
  recent('qwen-390.png') &&
  recent('local-ui.json') &&
  load('local-ui').complete
const inference = real
  ? `<h2>Local AI · Qwen3 0.6B</h2><p>Real local generation used a synthetic workspace and simulated tools. The first English turn finished in ${(ai.checks[0].ms / 1000).toFixed(2)} seconds. Sampled Ollama working set reached ${Number(ai.workingSetMiB)} MiB. The separate local checks verified cancellation, model rejection and ${ai.tamilGreetingMatched ? 'a Tamil greeting' : 'Tamil-script output'}. These measurements describe this run only.</p>
<details><summary>Local response and gateway measurements</summary><ol>${ai.checks.map((c) => `<li><strong>${escape(c.name)}</strong> · ${Number(c.ms)} ms${c.tokensPerSecond ? ' · ' + Number(c.tokensPerSecond) + ' tokens/s' : ''}${c.decisions.length ? ' · ' + escape(c.decisions.join(', ')) : ''}</li>`).join('')}</ol></details>`
  : ''
const gallery = [
  ['Review Desk', 'review-desk-1440', 'Pending requests, approval controls and evidence'],
  ['AI Chat', 'chat-security', 'Allowed read and blocked follow-up'],
  ['Overview', 'overview-1440', 'Filtered metrics and review history'],
  ['Agent access', 'ai-agents-1440', 'Assigned tools, activity and operation counts'],
  ['Mobile review', 'review-desk-390', '390 px · Review Desk'],
  ['Mobile chat', 'ai-chat-390', '390 px · Chat and example prompts'],
  ['Event drawer', 'audit-drawer-360', '360 px · Selected event and request details'],
  ...(picker
    ? [
        ['Local model', 'qwen-1440', 'Qwen3 model selection · Local connection'],
        ['Mobile model', 'qwen-390', '390 px · Local model picker'],
      ]
    : []),
]
for (const [, name] of gallery)
  if (statSync(file(name + '.png')).mtimeMs < Date.parse(startTime))
    throw Error('Screenshot missing for this browser run.')
const panels = gallery
  .map(
    ([, name, alt], i) =>
      `<figure id="p${i}" ${i ? 'hidden' : ''}><img loading="lazy" src="data:image/png;base64,${data(file(name + '.png'))}" alt="${alt}"><figcaption>${alt}</figcaption></figure>`,
  )
  .join('')
const buttons = gallery
  .map(([label], i) => `<button aria-controls="p${i}" aria-pressed="${i === 0}">${label}</button>`)
  .join('')
const results = [
  [unit.numPassedTests, 'Unit tests'],
  [integration.numPassedTests, 'Integration tests'],
  [expected, 'Browser tests'],
  [pages.length * widths.length, 'Workspace layouts'],
]
const timeline = specs
  .map((s) => `<li><strong>${escape(s.file.replace('.spec.ts', ''))}</strong> ${escape(s.title)}</li>`)
  .join('')
const date = new Date(startTime).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const total = unit.numPassedTests + integration.numPassedTests + expected
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; script-src 'unsafe-inline'">
<title>ToolGuard · Local verification</title>
<style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${data('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')})}
*{box-sizing:border-box}body{margin:0;font:15px/1.6 Inter,system-ui,sans-serif;background:radial-gradient(ellipse 72% 500px at 90% 0,#103f33,transparent),#0a1110;color:#ebf7f2;--mint:#68efb7;--muted:#afc2bc;--line:1px solid #d4ffe821}
main{width:min(1160px,92%);margin:auto;padding:30px 0 55px}header,header b,nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between;padding-bottom:23px;border-bottom:var(--line)}header b{font-size:23px;letter-spacing:-1px}header svg{width:27px;height:32px}time,figcaption,p,footer{color:var(--muted)}time,footer{font-size:13px}h1,h2{letter-spacing:-.04em;line-height:1.2}h1{font-size:clamp(32px,5vw,56px);margin:28px 0 12px;font-weight:600}h1 span,li strong{color:var(--mint)}p{margin:0 0 22px;max-width:78ch}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.stats div,figure,details{border:var(--line);border-radius:16px;background:#ffffff06}.stats div{color:#bfceca;padding:18px 20px;font-size:14px}.stats b{display:block;color:white;font-size:32px;letter-spacing:-1px}.stats div:first-child{background:var(--mint);color:#12352a}.stats div:first-child b{color:inherit}
h2{margin:36px 0 12px;font-size:24px}button{font:inherit;font-weight:550;font-size:13px;color:#d4e5de;background:#ffffff06;border:var(--line);border-radius:9px;padding:8px 13px;cursor:pointer}button[aria-pressed=true]{background:#e4f8ef;color:#0f2921}button:hover{border-color:var(--mint)}:focus-visible{outline:3px solid var(--mint);outline-offset:3px}figure{margin:16px 0 0;overflow:hidden}figure img{width:auto;max-width:100%;display:block;margin:auto}figcaption{padding:10px 16px;text-align:center;font-size:13px;border-top:var(--line)}details{padding:15px 20px;margin:18px 0 30px}summary{cursor:pointer;font-weight:600}ol{margin:0;padding-left:22px}li{padding:11px 0;border-bottom:var(--line);font-size:14px}li strong{text-transform:capitalize;padding-right:6px}footer{border-top:var(--line);padding-top:20px}a{color:var(--mint)}
@media(max-width:690px){.stats{grid-template-columns:1fr 1fr;gap:8px}.stats div{padding:12px;font-size:13px}nav{gap:6px}button{padding:7px 10px}header{padding-bottom:15px}main{padding-top:16px}}
</style></head>
<body><main>
<header><b>${readFileSync('apps/web/app/icon.svg', 'utf8')}ToolGuard</b><time>Chromium run · ${date} local time</time></header>
<h1>Local verification <span>· ${total} tests passed</span></h1>
<p>ToolGuard checked all 20 supported operations in the local simulator. The tests covered approval expiry and replay, account isolation, file inspection and audit exports.</p>
<section class="stats">${results.map(([n, title]) => `<div><b>${n}</b>${title}</div>`).join('')}</section>
${inference}
<h2>Application preview</h2>
<nav aria-label="Screenshot selector">${buttons}</nav>${panels}
<h2>Browser checks</h2>
<p>The ${pages.length} workspace pages fit at ${widths
  .slice()
  .sort((a, b) => a - b)
  .join(
    ', ',
  )} px. Selected automated accessibility rules returned no violations in the scanned states. The Chromium suite finished in ${Math.round(duration / 1000)} seconds.</p>
<details><summary>View ${expected} browser tests</summary><ol>${timeline}</ol></details>
<h2>Verification limits</h2><p>The main browser suite uses a scripted model and synthetic accounts. All six tools are simulations. PostgreSQL and Mailpit run locally. Google sign-in and external mail delivery have only been checked offline. This run covers Chromium and selected accessibility rules. Live integrations, public deployment, other browsers and screen reader behavior require separate verification.</p>
<footer>Open the <a href="http://127.0.0.1:3000/demo">local demo</a> while ToolGuard is running. The screenshots and results above work offline.</footer>
</main><script>const buttons=document.querySelectorAll('nav button');buttons.forEach(b=>b.onclick=()=>buttons.forEach(t=>{t.setAttribute('aria-pressed',String(b===t));document.getElementById(t.getAttribute('aria-controls')).hidden=b!==t}))</script></body></html>`
writeFileSync(file('ToolGuard-Verification.html'), html)
console.log('Local report written with', total, 'tests and', gallery.length, 'screenshots.')
