# Verification guide

Use only this local Windows instance, synthetic fixtures and disposable example.test addresses. Test mail is private. Keep code, Playwright browser binaries, artifacts and logs on D.

```powershell
Set-Location -LiteralPath D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ToolGuard\local\cache\pw'
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run doctor
npm.cmd run db:start
npm.cmd run db:migrate
npm.cmd run mail:start
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run test:integration
npm.cmd run build
npm.cmd run test:e2e
```

The production build is a prerequisite for the isolated browser harness. Rebuild after UI or API edits. Tests use a Node-owned Next server on 127.0.0.1:3002 and a gateway on 3102. The harness only accepts the managed loopback database configuration and substitutes the toolguard_test database and fresh signing keys. It disables external mail, OAuth and live tools. Test uploads go into ../local/temporary. The normal app can stay on port 3000. Do not run two isolated browser suites at once.

## Coverage

- Unit tests exercise tier boundaries, changes to authorized scope, dangerous source text, expiry, one-use receipts, policy previews and limited extraction for five file types.
- Integration tests include the HTTP gateway, PostgreSQL migration and role assertions, real local verification mail, session lifecycle, password reset, two-factor sign-in, workspace isolation, concurrent approval and document ownership.
- Browser tests exercise guided chat, attachment findings, conversation controls, registration, consent, sign-in, account deletion, approval gestures, policies, agent creation, exports, global search and settings. Disposable mail remains in local Mailpit. An interrupted test can leave an isolated synthetic user.
- The width matrix checks the shell and principal cards at 360, 390, 768, 1024, 1366, 1440, 1536 and 1920 px. Check screenshots separately for clipping and spacing. Automated accessibility checks use selected axe WCAG A/AA rules in Chromium. They do not establish WCAG conformance or coverage of every screen reader, keyboard flow or browser.

Reports and images are kept under D:\ToolGuard\local\reports. To save Vitest JSON, append `-- --reporter=default --reporter=json --outputFile=../local/reports/unit.json` to npm test, and use a different filename for integration tests. Browser runs write browser.json, viewports.json and accessibility.json. Avoid sharing raw reports or screenshots if any personal data has been entered.

After the full run, use `npm.cmd run report` to combine the successful JSON results and seven synthetic screenshots into `D:\ToolGuard\local\reports\ToolGuard-Verification.html`. The gallery opens offline. Both Vitest JSON files and the complete browser reports are required. Use the saving commands below from the project directory after setting the environment above.

```powershell
npm.cmd test -- --reporter=default --reporter=json --outputFile=../local/reports/unit.json
npm.cmd run test:integration -- --reporter=default --reporter=json --outputFile=../local/reports/integration.json
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run report
```

The operation catalogue is checked against all registered adapters, including permission changes while approval is pending. The browser checks include editing an operation grant, custom date filters, event-time status, a phone-sized details drawer, filtered exports and alert dismissal. See PROGRESS.md for the actual results and remaining limits.


## Free local inference checks

The standard isolated browser suite deliberately disables inference. It verifies that a stale picker result leads to an explicit error and requires choosing Demo manually. For the separate real model checks, run the optimized local app on 3000 and its gateway on 3101. Run these commands in a second project console with the same D drive environment.

```powershell
npm.cmd run test:local
npm.cmd run test:local:ui
npm.cmd run report
```

The first check records timing, token counts, a sampled Windows process working set and decision labels in `../local/reports/local-ai.json`. It uses temporary synthetic conversations and exits that demo session. The UI check opens a new synthetic browser context and captures the picker on desktop and mobile. The additional real checks are separate from the unit, integration and isolated Chromium pass totals. The memory measurement covers the sampled Ollama processes, not a system-wide peak. The history and language checks are short examples, not a language benchmark.

