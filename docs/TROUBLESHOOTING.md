# Local troubleshooting

| Symptom | Safe recovery |
| --- | --- |
| The page cannot connect | Run npm.cmd run doctor from D:\ToolGuard\app. Check the launcher output and http://127.0.0.1:3101/health. Use http://127.0.0.1:3000/ rather than a LAN address. |
| A port is busy | Reuse the existing ToolGuard instance or use npm.cmd run stop from D:\ToolGuard\app. This signals the web and gateway launcher. Mailpit and PostgreSQL have separate commands. Do not terminate unrelated services. |
| Doctor reports a check failure | Compare the indicated setting with SETUP-WINDOWS.md and the private project configuration. A process-level environment override can mask a valid local setting. Keep credentials private and retain the original database. |
| Verification report cannot be generated | Use the full suite and both Vitest JSON commands in TESTING.md. A filtered browser run replaces browser.json with a partial set of results. |
| Windows reports a junction error | The launcher explicitly uses Webpack. Run npm.cmd run dev or dev:demo through the project launcher. |
| Account services are disabled | Demo-only mode needs no database. Stop it, then use npm.cmd run dev for full local services. |
| Verification email is missing | Open http://127.0.0.1:8025 on this computer. Check the exact address and time. Request a fresh code after the cooldown. Codes expire after five minutes. Use only synthetic local addresses. |
| OTP or password reset fails | Use the newest code, keep the original browser flow and check time settings. Never paste a code into a chat. |
| A request disappeared | Check Audit Logs for expiry, rejection, chat removal or a permission change. Start a new authorized request. Do not retry an old approval. |
| Attachment rejected | Check the actual file format and size. Use plain supported text, simple text PDFs or macro-free DOCX. Files containing active or remote content can be refused. |
| Database check fails | Read DATABASE-SETUP.md and verify the original data directory and cluster identity. Do not initialize a new database over an existing one. |
| Browser test server fails | Start the managed PostgreSQL and Mailpit services. Verify local ports 3002 and 3102 are free. Rebuild before retrying. |
| npm scripts are restricted in PowerShell | Invoke npm.cmd directly. Do not weaken the system execution policy. |
| Demo was reset | Demo data is held in the gateway process. Use a verified local account for persistent records. |


## Local model

- **Ollama offline.** Run `npm.cmd run ai:start`. If the desktop app owns port 11434, choose Quit Ollama in its tray menu first. Only the signed project runtime is accepted. Restart ToolGuard after a failed launcher check. Keep the service on loopback.
- **Model unavailable.** Check the local model picker and use Refresh models. The D drive installation includes Qwen3 0.6B only. Do not remove model files, change the database or initiate a large download to resolve a port conflict.
- **Slow answer.** Try a short prompt, close unused heavy applications and allow time for the first load. Stop discards incomplete generation. Check the audit log before repeating an action.
- **Proposal denied.** Try a supported example from AI Chat. ToolGuard requires exactly one matching function with no model-supplied arguments. Keep the security checks enabled. Use the scripted demo for a predictable walkthrough.
- **No real email in an inbox.** Account verification goes to local Mailpit. Agent email actions are simulations even when using Qwen. Live Google login, external delivery and mailbox consent are separate steps requiring approval.

