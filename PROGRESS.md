# ToolGuard · Development record

ToolGuard is a local AI agent tool-use firewall. The original 44-section brief is preserved in PROJECT_REQUIREMENTS.md. Continue from the current installation in D:\ToolGuard\app. The existing private runtime, data, reports, cache and temporary storage are under D:\ToolGuard\local.

## Current state

2026-12-24 · Phase 11 local Ollama integration and Phase 15 local regression passed. Phases 12–14 are prepared and tested offline, with live integrations deferred. Phase 16 evaluation is complete. No deployment. Latest totals are 239 automated tests and 88 responsive workspace checks. The final handoff at the end supersedes earlier pending notes.

Phase 10 · Verified local demonstration on 2026-12-23. All 158 automated tests passed, consisting of 125 unit, 18 integration and 15 Chromium tests. TypeScript, ESLint, the optimized build and all nine doctor checks passed. The completed verification and handoff are at the end of this log. Earlier pending notes are historical.

- Phases 1–2 · The Next.js shell, landing and legal pages, glass Review Desk, chart and queue, chat, preferences, keyboard navigation, motion and transparency controls are implemented.
- Phases 3–4 · Existing PostgreSQL 18 installation and three migrations verified. Workspace isolation, authenticated accounts, consent, OTP, recovery, session controls, profile images and local Mailpit delivery are wired. The database recovered automatically on restart. No data directory, role or private configuration was replaced.
- Phases 5–6 · A separate loopback gateway validates and evaluates proposals. It checks permissions, risk, evidence and trusted scope, revalidates time-limited approvals and binds each simulation to a single execution receipt.
- Phases 7–8 · Streaming chat, history, local document inspection and a deterministic model provider work with simulated Gmail, Files, Browser, Database, Terminal and API adapters. Signed demo workspaces use temporary memory. Verified accounts persist in PostgreSQL.
- Phase 9 · Agent and policy management, monitoring, audit exports, alerts and usage controls are connected.
- Installed locally · Node 26.15, npm 11.21, Next 16, React 19, TypeScript, Inter, Motion, Lucide, Better Auth, pg, Drizzle, Zod, Nodemailer, Sharp, file parsers, Vitest, Playwright and axe. See package-lock.json for exact resolved versions.
- External dependencies · Google sign-in, provider credentials, live integrations and public deployment remain disabled. The test suite uses synthetic identities and an isolated database. Production review, real delivery, cross-browser and assistive-technology testing are outside the verified local results.

## Local startup

From PowerShell, run the following in a new session. Use npm.cmd run dev:demo in place of dev for the in-memory demo. See README.md and docs/TESTING.md for the test and build sequence.

```powershell
Set-Location D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ToolGuard\local\cache\pw'
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run doctor
npm.cmd run dev
```

The optimized local launcher uses `npm.cmd start` after the database and mail services are running and the app is built. Use `npm.cmd run stop` from this directory to close its web and gateway processes before changing modes. For normal development the dev command above starts the managed services automatically.

## Continuation audit
Read the complete brief and both project instructions. The original requirements file matches the pasted source. README was absent and has been added. Existing Review Desk and Chat rendered in Chromium before interruption. Gateway reports and the three migration files are present. The old phase 1 checklist predates that work. Webpack avoids the Windows junction failure seen with Turbopack. Continuing from integration and browser validation. No reset or reinstall performed.

## Integration milestone
Development and test databases checked with three migrations. Local Mailpit capture and database login flows verified. 65 unit tests and 17 integration tests passed including the nine database and authentication tests. Reports are in ../local/reports/unit.json and integration.json. Fixed missing background asset and captured a real demo dashboard preview. Fixed one prefer-const lint error and removed unused imports. Added test server isolation and exposed existing chat retention controls. Browser checks and build pending.
Browser milestone. Account registration, OTP, sign-in and removal verified on the isolated deployment. All 88 workspace width checks passed. Build, TypeScript and ESLint passed on the first restored snapshot. Wired policy previews to the actual rules engine after a successful unit check. Opt-in notices now honor the selected approval and security categories.
Added owner-only profile picture processing, optional Mailpit alerts, and explicit sandbox and account selection. Fixed an ambiguous notification test selector. The first browser audit found inconsistent SVG and sidebar accessibility labels, corrected before the final rerun. A temporary Windows test server needed explicit cleanup, the launcher now owns test child processes directly.

## 2026-12-23 · Restored baseline

The last saved optimized build passed type checking, lint, 67 unit tests and 18 integration tests. Rechecked doctor, PostgreSQL identity and migrations, and Mailpit. Reran test:e2e in isolation. All 13 tests passed in 1.7 minutes including 88 workspace width checks, public pages, account lifecycle, approval controls, chat and selected automated accessibility checks. The accessibility report contained no violations for the scanned states. Reports are in ../local/reports. The stale phase-one checklist has been reconciled with the running application.

Next, tighten intent matching, validate agent grants, check monitoring ranges and repeat regression testing. No remaining error from the interrupted browser run.

## 2026-12-23 · Bound chat intent

Replaced keyword fallback with complete, bounded requests. Negated, conditional, multi-target, unrelated upload and mismatched scenario prompts now need clarification. Explicit synthetic forwarding and file sharing retain the exact recipient and require one-time approval. Policy checks include attachments. Corrected the brief response for a direct forward denied by policy. All 88 unit tests and TypeScript passed. Next, add operation-level permissions and verify policy preview and persistence.

## 2026-12-23 · Agent and policy permissions

All 20 simulated operations can now be selected individually in both forms. New tool assignments default to operations that do not require review. Existing tool grants remain compatible, omitted permissions cannot widen a stored restriction, and stale policy or agent edits are refused. Operations use the existing JSONB payloads. No schema or database configuration change was required. Policy simulation checks the real attachment. The chat catalogue fills the composer for review.

TypeScript passed, followed by 113 unit tests and 18 integration tests. These include the registry, every example, empty grants, revoked reviews, out-of-date edits, policy simulation and PostgreSQL round-trip with four concurrent approval attempts. Browser checks for the new forms and examples are queued for the next optimized build. Next, verify time ranges and audit events.

## 2026-12-23 · Monitoring date ranges

Fixed Overview applying a second seven-day cutoff to the filtered chart. Period selection, event rows, risk counts and the trend now use the same local calendar days. Historical custom ranges include both endpoints. Long periods are grouped in at most 30 buckets, without dropping older events. Human rejections are separate from automatic blocks. All 120 unit tests and TypeScript passed. Next, verify the event detail drawer, downloads and alert delivery.

## 2026-12-23 · Event review, exports and alerts

Audit navigation now selects the precise event. The drawer records the event-time status and shows related requests in trace order. A fresh server-side workspace and user check precedes downloads, with an authorization record. Filtered event CSV and JSON use stable fields and omit private chat text, document names, drafts and recipients. Spending thresholds, reports and approval or block alerts use the delivery state recorded at the time of each event. Mini charts are based on workspace data. 125 unit and 18 integration tests passed. Final lint, build and browser checks pending.

## 2026-12-23 · Runtime checks and browser review

The optimized build, doctor, typecheck, lint, 125 unit tests and 18 integration tests passed. Doctor now checks the local binary, permission, role, provider and storage prerequisites and signals failure on invalid settings. Added npm run stop for local application launchers. Chromium passed 14 of 15 tests including all eight widths, the account lifecycle and automated accessibility scans on 18 pages. The new monitoring test needed its Overview locator scoped to sidebar navigation. The isolated rerun passed. Screenshot review identified narrow labels in the 360 px audit drawer. Fix before the final complete run.

## 2026-12-23 · Local launch and mobile corrections

Started the existing demo on 127.0.0.1, verified the gateway health response and confirmed that account mode and Google were off. Regenerated the public Review Desk preview from a synthetic Chromium session. The stop signal closed only ports 3000 and 3101. PostgreSQL and Mailpit stayed available. A process-only incorrect log path made doctor exit nonzero as expected. No private configuration changes. Fixed mobile drawer labels, balanced metric cards and preserved dashboard chart periods when opening event categories. The monitoring rerun passed before the label adjustment. Running the full regression suite again.

## 2026-12-23 · Final local regression

The complete rerun passed 15 of 15 Chromium tests with zero skips, failures or flaky results in 167 seconds. The drawer was inspected at 360 px after the label fix. Both the workspace matrix of 11 pages at 8 widths and the public matrix of 7 routes at 8 widths passed. Selected axe rules reported zero violations in 18 scanned states. The latest optimized build, lint and TypeScript checks passed. Vitest JSON reports contain 125 unit and 18 integration passes. The original requirements digest still matches. Added a repeatable offline verification report with 158 tests and seven synthetic previews. Final step is a local startup and report smoke check.

## 2026-12-23 · Verified handoff

- Started the optimized full local app on http://127.0.0.1:3000 and the gateway on 3101. Confirmed active account mode, test mode off, local Mailpit on 8025 and Google off. Rechecked toolguard_dev and toolguard_test with the managed server and three restricted roles. No schema or credential changes.
- Opened the landing page, registration, sign-in, Review Desk and AI Chat in Chromium. A fresh sandbox allowed the sample read and blocked the untrusted follow-up. The smoke check recorded no browser errors. Screenshots of all major pages were reviewed. The standalone report loaded at 1280 and 360 px, including all seven image panels and 15 browser test descriptions.
- Reports live in D:\ToolGuard\local\reports. Read ToolGuard-Verification.html, unit.json, integration.json, browser.json, accessibility.json and viewports.json. Use npm.cmd run report after the full suites in docs/TESTING.md. No known failing test in the verified run. Earlier failed-run artifacts are historical.
- The demonstration model recognizes bounded English tasks. The six tool adapters remain simulated. No external mail delivery, real provider, personal account connection or public deployment was enabled. Only the local synthetic environment and selected Chromium accessibility states were tested. The archive was checked by reading its manifest and extracting SQL to the null device. A full restore was not performed.
- Next session, check the running ports and read the current project documents before further edits. Reuse the managed database and migrations. Live provider approval and consent, deployment review, a separate restore rehearsal and broader device and screen reader validation would be separate follow-up work.


## 2026-12-23 · Phase 11 hardware and local runtime

Read the Phase 10 record, original requirements and gateway, chat, session and store code. The owner requested free on-device inference. CPU is an Intel Core i5-8350U with 4 cores and 8 logical threads. Windows 11 Pro build 26300 reports 8 GiB installed, 7.91 GiB usable and 1.25 GiB available at inspection. Integrated UHD 620 has no confirmed discrete VRAM. D had 95.34 GiB free. The existing signed Ollama 0.40.25 installation had no local or loaded models. Selected Qwen3 0.6B Q4 (about 523 MB) over the 1.4, 2.5 and 5.2 GB alternatives due to memory pressure. No paid services.

Copied the signed CLI and CPU libraries to D:\ToolGuard\local\ollama and verified the signature. The project launcher enforces loopback, OLLAMA_NO_CLOUD=1, D-only model storage, one generation and a 2048-token context. Verified the logged cloud and model settings before requesting any model. Existing tray app on 11434 initially required a separate staging listener on loopback. Integration and checks in progress.

## Phase 11 · Ollama ready

The signed D drive CPU runtime now owns 127.0.0.1:11434. The original desktop installation remains present. Staging was interrupted, the final pull resumed on the requested port, and the Ollama API reported success for qwen3:0.6b, 522,653,767 bytes, digest 7df6b6e09427a769808717c0a93cadc4ae99ed4eb8bf5ca557c90846becea435. Verified the server log for D:\ToolGuard\local\ollama\models and disabled cloud inference. All runtime variables are launcher-scoped. Stopped only the previous ToolGuard web and gateway launcher for integration. PostgreSQL and Mailpit are unchanged.

## 2026-12-24 · Phase 11 resumed after interruption

Rechecked AGENTS.md, original requirements, README, progress, database guards, source and reports. No Git metadata is present. The last verified full suite was Phase 10 with 158 passes and 88 workspace layout checks. The interruption followed the initial Ollama server module, private completion envelope and API edits, before UI integration or a recorded full rerun. Reused the D model and runtime. The desktop Ollama app had taken the loopback port with an empty model list. Restored the signed project runtime and verified qwen3:0.6b via /api/tags. Startup exceeded the original three-second probe, increased it to 25 seconds. PostgreSQL identity and restricted role checks for both databases and Mailpit startup passed. No database reset or external action.

Modified apps/gateway/{ollama,provider,server,service}.ts, packages/core/{types,models}.ts, packages/security/contracts.ts, apps/web/session.ts, apps/web/app/api/chat, Chat.tsx, Settings.tsx, Manage.tsx, chat.css and scripts/ollama.ps1. Real local streaming, bounded history, function-call gating and token metadata are wired. The initial provider typecheck passed. The first manual probe produced native read and send calls and an English greeting. Tamil phrasing was poor. Pending tasks are local model regression tests, UI verification, and Phases 12–16. Use the local Qwen model only. No manual credential input is required for Phase 11.

## 2026-12-24 · Phase 11 real inference checkpoint

Current phase is 11. Added scripts/test-local.mjs, tests/ollama.test.ts, npm ai:start and test:local, restricted model preferences and original-model regeneration, and limited Next build workers to two for this laptop. Updated scripts/ollama.ps1 to resolve the Windows PowerShell signature module correctly. Typecheck and optimized build passed. The first real stream check found that Qwen returned an extra function parameter for the email task. The gateway denied it. Removed redundant user text from the function description in apps/gateway/ollama.ts. Kept strict empty-argument validation. All 14 local unit tests passed.

Rebuilt and verified npm run test:local on loopback in a fresh synthetic session. English, context recall, streaming, saved history, regeneration, a Tamil greeting, stopping before commit, invalid model refusal, native read and send calls passed. Forward blocked, send pending, other-workspace read blocked. D:/ToolGuard/local/reports/local-ai.json recorded 27.1–36.2 output tokens/s in that short run, 2.566 s for first English turn, 838 MiB sampled working set. Small model quality and speed vary. No live tools or new downloads. No unresolved test failure here. Next verify the browser picker, continue Phases 12–16 and run the entire suite. If a desktop app claims port 11434 on reboot, use Quit Ollama and npm run ai:start. No manual action now.


## 2026-12-24 · Phases 11 browser and 12 provider readiness

scripts/test-local-ui.mjs and npm run test:local:ui verified Qwen in Chromium, token display, model persistence and the 390px / 1440px picker. Screenshots in ../local/reports/qwen-*.png. Phase 11 local checks passed. Phase 12 extended existing Better Auth and Nodemailer setup in apps/web/account-providers.ts, auth.ts, auth-mail.ts, app/api/auth/[...all]/route.ts, tests/account-providers.test.ts and docs/AUTHENTICATION.md. Google is identity-only with a checked authorization URL. External SMTP is limited to an explicitly enabled Brevo relay and TLS. Actual .env unchanged. No credential values copied.

Typecheck, 12 provider tests including locally generated Google URL, and all 18 PostgreSQL and Mailpit integration tests passed. No known local error. Google credentials and external SMTP credentials absent. Real callback, account consent and external mail delivery remain unverified. Owner approval, separate test identities, verified free sender and private server settings are required for a live check. Do not enable them automatically. Next implement the disconnected Gmail read-only boundary and synthetic tests.


## 2026-12-24 · Phase 13 read-only Gmail preparation

Implemented packages/security/gmail.ts with no registered network transport. It bounds list and preview requests to the current inbox, checks a distinct read-only grant and owner before and after each request, and filters untrusted content. The Gmail simulation in packages/security/adapters.ts now shares the snippet validator. tests/gmail.test.ts uses synthetic JSON responses only. The gateway and Gmail unit run passed 72 tests, including 21 new cases. Typecheck passed. No local failures. No OAuth token, mailbox or Gmail connection was created.

Pending manual gate for live use is explicit owner authorization with a separate test mailbox, restricted scope and cost review. Token custody, revocation, the actual network transport and audit-only server integration remain disabled and would require a separate approved implementation. Next build offline resource-specific adapters for the remaining five simulated tools and test with the existing gateway.


## 2026-12-24 · Phase 14 offline integration checks

Added packages/security/offline.ts and tests/offline.test.ts, updated packages/security/adapters.ts. The remaining simulated Browser, Files, Database, Terminal and API tools read immutable sample projections. All six tools revalidate target, count, attachment and fixture version before execution. Existing approved sample actions and local document analysis are preserved. Writes still issue simulation receipts only. No new live network, shell, database or disk tool was enabled.

114 tests across offline adapters, gateway, bounded intent and file inspection passed. ESLint passed. No known failure. Real integrations are deferred pending named targets, explicit authorization and least-privilege review. Next run Phase 15 defensive hardening and the full isolated verification suite, then evaluate Phase 16 hosting without deploying.


## 2026-12-24 · Phase 15 defensive checks in progress

Modified scripts/run.mjs, scripts/ollama.ps1, apps/gateway/{ollama,service}.ts, apps/web/Chat.tsx, apps/web/app/api/chat/stream/{route,local}.ts, packages/security/inspect.ts and tests/{auth.integration.test.ts,chat.spec.ts,ollama.test.ts}. The launcher checks the signed D runtime and loopback/cloud settings in a separate environment. Isolated browser tests cannot run the model. Added bounded streams, masking across chunks, removal of prior tool turns, provider-specific retries, concurrency limits and response findings. Added a PostgreSQL round-trip test for generation and usage metadata and a browser outage case.

Nine doctor checks, TypeScript, lint, 204 unit tests and 19 integration tests passed. The full optimized rebuild and isolated Chromium checks are running. No outstanding failure so far. Three old completed PostgreSQL backup catalogues were readable with pg_restore --list. A prior zero-byte .dump.partial is not a backup and was preserved. No restore, schema change or user-data operation was performed. Next verify all responsive layouts and re-run real Qwen on the optimized build. Phase 16 remains an evaluation only.


## 2026-12-24 · Phase 16 evaluation only

Added docs/LOCAL-RELEASE.md and updated README.md, docs/SECURITY.md, docs/TESTING.md and the status label in scripts/doctor.ts. Reviewed Google read-only restrictions, account provider limits, Cloudflare Pages Free and Render Free against the existing D drive, loopback and ₹0 requirements. Recommend the existing local installation. Only a separately approved static presentation could be considered for Pages. Render Free does not fit the persistence boundary. No cloud account, public tunnel, deployment or paid subscription created. No manual action needed to stay local.

Optimized build passed. Isolated Chromium checks are still in progress. Next collect the browser results, rerun the live local checks with the hardened launcher, and regenerate the offline report. Do not assume live provider or deployment approval.


## 2026-12-24 · Browser verification checkpoint

The first browser rerun showed the expected local outage message but the new alert selector also matched the Next.js route announcer. Scoped tests/chat.spec.ts to the AI Chat region. Full rerun required before sign-off. The earlier Phase 10 report is historical. Updated scripts/report.mjs and scripts/test-local-ui.mjs so recent real inference measurements and local picker screenshots are included separately from isolated test totals. No changes to application styling. Next complete the browser suite, then run npm run test:local, npm run test:local:ui and npm run report.


## 2026-12-24 · Phase 15 regression suite passed

Scoped alert fix verified. The complete Chromium rerun passed all 16 tests in 3.3 minutes with zero workspace overflow failures across 11 screens and 8 widths. All 204 unit and 19 integration tests passed, for 239 automated tests. The optimized build, updated doctor, TypeScript and ESLint passed. Updated docs/ARCHITECTURE.md, docs/API-DOCUMENTATION.md, docs/DEMO-GUIDE.md, docs/THREAT-MODEL.md, docs/SETUP-WINDOWS.md and docs/TROUBLESHOOTING.md. PROJECT_REQUIREMENTS.md matches the original SHA-256 digest. No database migration or new dependency. Next verify the real local provider and new offline report independently. No manual steps needed for local testing.


## 2026-12-24 · Local handoff after Phases 11–16

The last earlier verified milestone was Phase 10. Work resumed at the partially written Phase 11 server integration. The local deliverables and independent checks through Phase 16 are now complete. The approval-dependent parts remain open. No Git repository was present at this location. Keep these files as the source of truth.

- **Runtime and fixed issue.** The restricted Windows launcher initially lacked PATHEXT for netstat.exe. Added the required Windows executable extensions in scripts/run.mjs, started the optimized application and rechecked the local model through the application. The final launcher and report scripts passed ESLint. No current known local test or startup errors. Web 3000, gateway 3101, Mailpit 8025/1025 and Ollama 11434 were listening only on 127.0.0.1. Verified the gateway health, enabled local account mode, Mailpit and disabled Google sign-in. Current build is running. No deployment.
- **Real local tests.** npm run test:local passed with Qwen3 0.6B, model size 522,653,767 bytes. First English turn 2.549 seconds, first streamed text at 2.397 seconds. Context recall 489 ms, regenerate 272 ms, Tamil greeting 1.093 seconds. Sampled 20.0–32.8 output tokens/s and 835 MiB maximum observed Ollama working set. Small-model answers and speed vary. Tamil fluency is limited. Stopping prevented an incomplete turn from being recorded. Unknown models were rejected. Native read created a blocked forward in the same trace. Native send stayed pending. Unauthorized workspace access was blocked. No external effects.
- **Browser and report.** npm run test:local:ui passed with saved selection and desktop/mobile screenshots. npm run report wrote D:/ToolGuard/local/reports/ToolGuard-Verification.html. Checked the offline file in Chromium, all nine image tabs, Qwen measurements, totals, 390px and 1280px widths, and absence of remote loads. The 239 total excludes standalone local inference probes. The isolated Chromium result has 16 passes, zero skipped, flaky or unexpected tests, 88 layout passes and no reported violations in selected automated accessibility checks. Earlier failed runs are historical. Latest result files include unit.json, integration.json, browser.json, local-ai.json, local-ui.json, viewports.json and accessibility.json under ../local/reports.
- **Preserved.** No new dependency, public deployment, paid provider, live connector, personal mailbox, database reset or schema change. The original brief, auth database and role configuration remain in place. Earlier backup files remain untouched. No verified production readiness claim.
- **Restart.** From D:/ToolGuard/app, set the process environment described in docs/SETUP-WINDOWS.md. Run npm.cmd run db:start, npm.cmd run mail:start and npm.cmd start with the current build. The launcher checks the D drive Ollama runtime automatically. If the desktop app occupies port 11434, quit that app and run npm.cmd run ai:start, then restart ToolGuard. Open http://127.0.0.1:3000/demo#AI%20Chat and select Qwen3 0.6B. Use Demo · Scripted for reproducible demonstrations.
- **Next step requiring the owner.** Stay local unless the owner explicitly authorizes a separate Google test client and verified no-cost account sender. Do not ask for secrets in chat. Follow docs/AUTHENTICATION.md for a controlled sign-in and email test. Gmail needs separate consent, restricted-scope review, token handling and a reviewed transport. The other five live tools need individual target authorizations. Keep all six simulations active. See docs/LOCAL-RELEASE.md for the cost and deployment decision. No action is required to use local Qwen today.


## GitHub source publication and profile

The owner requested a public repository. Git is initialized in this project and main tracks https://github.com/udhaiSAi2007/ToolGuard. The initial import contained 121 files. The local .env, PostgreSQL data, backups, models, logs and dependency directories were excluded. Checked the import against the local credentials before publishing. The public GitHub profile README now links ToolGuard in the My Projects table. Unauthenticated GitHub API checks confirmed public access, the project commit and the profile row. This was a source publication only. The running application remains local. No application code changed in this step and no manual action is pending. Continue to keep private runtime data out of Git.

## Vercel browser demo

Corrected the Vercel root to apps/web and verified that the deployment of 99f64da reached Ready. The public demo could not reach the local gateway. Added an owner-approved in-memory simulation using the existing scripted policy logic. Local services and origin checks remain unchanged. The demo build, TypeScript, lint and 207 unit tests passed. Browser checks covered the desk, an injection scenario, audit history and refresh. Database integration and full local end-to-end suites were not run in this pass.

## Hosted accounts, files and AI chat

Added a production-only GitHub OAuth flow, private PostgreSQL schema, server-side policy checks, expiring uploads and rate-limited AI Gateway chat. The demo remains isolated. TypeScript, lint, a hosted Next.js build with synthetic settings and 211 unit tests passed. A temporary PostgreSQL test verified repeated migrations, two OAuth sessions, upload isolation and expiry, and chat persistence. That test simulated GitHub and AI responses. Live verification still depends on the production database and free AI credit. The original laptop integration and end-to-end suites were not run.

## Hosted verification

The production build connected to Neon and created the private schema. Verified GitHub sign-in, reopening the saved document conversation after a refresh, and previewing synthetic TXT, PDF, DOCX, CSV and JSON files on Vercel. The free AI credit balance was zero when testing ordinary chat. A real model reply remains unverified. Updated the chat status to distinguish document inspection from model generation. The attachment UI now indicates pending removal and shows exact byte counts for small files.

Vercel's live catalog marked GPT-5.4 nano as eligible for free credit. Switched the chat model, updated provider disclosures and tested the request shape with a simulated response. TypeScript, lint and 212 unit tests passed. Free credit activation and a live model response still require verification.

## Groq chat

Replaced the Vercel AI Gateway call with GroqCloud's GPT-OSS 20B chat endpoint. The server reads GROQ_API_KEY only at request time. Added shared request limits, Groq key redaction and a test for missing credentials. Attachments and simulated results stay outside the model request. TypeScript, lint and 213 unit tests passed using synthetic provider responses. Confirm a live reply after adding the production secret and redeploying.

## Mobile PWA

Added a standalone manifest, generated PNG icons, phone navigation, safe-area spacing and install guidance. The worker caches only the public offline notice. Accounts, files and chat require connectivity. Production build and 215 unit tests passed, including worker cache and request routing tests. Physical iOS and Android installation still needs device testing.

## Production chat

Verified a live Groq GPT-OSS 20B reply on Vercel with a synthetic prompt. The narrow layout moved Send when the message field lost focus. Keep the composer font stable and hide tabs based on available viewport height instead of input focus.

Hosted chat now credits Udhai Sai as ToolGuard’s founder and distinguishes the app from its model and hosting provider.

