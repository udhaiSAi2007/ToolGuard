# ToolGuard

**Secure Your AI. Control Every Action.**

A local AI agent tool-use firewall with a Next.js Review Desk, guided chat scenarios, a standalone policy gateway, PostgreSQL and Better Auth. AI Chat supports real local inference using Ollama and a separate scripted Demo option. All six external tool adapters stay simulated. A simulation never sends a Gmail message, runs SQL supplied by a user, executes shell commands or contacts external tools.

## Hosted demo

[Open the Review Desk](https://toolguard-rho.vercel.app/demo). Vercel runs the scripted simulation in the current browser tab. Use synthetic data only. Refresh to reset the demo. There is no connection to the laptop, account database, Ollama or file uploads. The browser simulation cannot authorize real actions.

Vercel uses the Next.js preset, root `apps/web`, and the default Next.js output directory. Include files outside the root for shared code. Run `cd ../.. && npm ci` for installation and `cd ../.. && npm run build` for the build. The demo is selected at build time by `VERCEL=1`. For local preview set `TOOLGUARD_BROWSER_DEMO=1` for the build and web server only.

## Open the project

In PowerShell, use the existing installation.

```powershell
Set-Location D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run doctor
npm.cmd run dev:demo
```

Open [Review Desk](http://127.0.0.1:3000/demo) or [the landing page](http://127.0.0.1:3000/). Press Ctrl+C before changing modes. For accounts and local mail, run `npm.cmd run dev` and visit [Sign up](http://127.0.0.1:3000/signup). Use only synthetic information. [Mailpit](http://127.0.0.1:8025/) captures local messages. It does not deliver to a personal inbox. The optional PowerShell launcher accepts `-Full` for account mode. Use `npm.cmd run stop` from a second project console to stop the app and gateway while leaving Mailpit and PostgreSQL running.

## Use the free local model

The launchers check the signed D drive Ollama runtime when installed. They do not pull models. Open [AI Chat](http://127.0.0.1:3000/demo#AI%20Chat) and select **Demo model → Qwen3 0.6B** for real local conversation. The scripted provider remains selectable. Failed model calls show an error. Stop interrupts generation. Regenerate creates a fresh answer without repeating a tool action. Try a second message about a detail from the first turn, or ask for a short Tamil greeting. Use synthetic data only.

For the verified optimized build use `npm.cmd run db:start`, `npm.cmd run mail:start` and `npm.cmd start`. If the desktop version of Ollama occupies port 11434, quit it from the tray, use `npm.cmd run ai:start` and restart the app. See [local release and deployment decision](docs/LOCAL-RELEASE.md) for hardware, configuration and limits. [Google and account email setup](docs/AUTHENTICATION.md) is optional and inactive.

## Try a tool request

[Open AI Chat](http://127.0.0.1:3000/demo#AI%20Chat) and choose **Tool examples** to insert a sample. Try **Forward attachment** to see the exact recipient, attachment, policy and one-time approval. Try **Spot a hidden instruction** to compare a permitted read and blocked follow-up in the same trace. The [three-minute demo](docs/DEMO-GUIDE.md) includes more examples.

Under **AI Agents** or **Security Policies**, select tools and expand **Allowed operations**. New grants keep sending, forwarding, sharing, ticket updates and API submissions off until selected. The gateway checks both grants before a request and again at approval. Use **Audit Logs** to search by trace, inspect event-time status and download selected records.

## Project map

- `apps/web` contains App Router pages, session handling and the browser-facing API.
- `apps/gateway` evaluates scoped proposals and controls execution on loopback.
- `packages` holds contracts, security logic, file inspection and persistence.
- `../local` contains private local data, PostgreSQL, Mailpit, browser cache and test reports. Never publish this directory or .env.
- [Windows setup](docs/SETUP-WINDOWS.md), [database](docs/DATABASE-SETUP.md), [demo](docs/DEMO-GUIDE.md), [testing](docs/TESTING.md) and [security](docs/SECURITY.md) describe operation and limits.

Start a continuation with [progress](PROGRESS.md), [conventions](AGENTS.md) and [requirements](PROJECT_REQUIREMENTS.md). This is a development environment. External accounts, real tool access, production isolation and public release require separate review.
