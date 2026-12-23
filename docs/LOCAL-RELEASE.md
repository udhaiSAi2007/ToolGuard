# Local release and deployment decision

**Keep the full application on this laptop.** It meets the current ₹0 budget, D drive storage rule, local inference requirement and private-access requirement. All deployment and account setup steps below are conditional on separate approval. No cloud resources were created.

## Phase 11 · Local inference

Use the [AI Chat workspace](http://127.0.0.1:3000/demo#AI%20Chat). Select **Demo model → Qwen3 0.6B**. The picker reports the local connection and disables unavailable models. Demo uses a deterministic script. The chat tool cards and approvals always refer to simulated operations. Real model responses appear with token and speed information when available.

The laptop has an i5-8350U, 8 GiB installed RAM and Intel UHD 620 graphics. Dedicated VRAM was not established. Available memory during initial selection was about 1.25 GiB. A single CPU worker with three generation threads runs the installed 523 MB Qwen3 0.6B. The [model catalogue](https://ollama.com/library/qwen3/tags) also lists 1.7B at about 1.4 GB, 4B at 2.5 GB and 8B at 5.2 GB. Download size excludes active context and runtime memory. Only 0.6B was downloaded. Try simple English requests and short Tamil greetings. Small-model grammar and function selection can vary. A failed proposal stays blocked.

The project starts the signed runtime in `D:\ToolGuard\local\ollama`. Its [Windows configuration](https://docs.ollama.com/windows) sets OLLAMA_MODELS to the models directory there. The [local-only setting](https://docs.ollama.com/faq) is OLLAMA_NO_CLOUD=1 and the server binds only to 127.0.0.1 on port 11434. These variables apply to the project process. The original desktop installation remains untouched. If it claims that port on sign-in, use its tray menu to quit Ollama, run `npm.cmd run ai:start` from the project directory, then restart ToolGuard. No automatic model pulls occur.

The server uses [Ollama chat](https://docs.ollama.com/api/chat) with a bounded history of up to eight messages, a 1,536-token context and a 1,600-character input limit. It streams text, reports token counts and requires a completed response before commit. Stopping before completion discards the partial turn. Already committed decisions remain in the audit log. Regeneration creates a new saved reply and never repeats a tool. Demo history is temporary. Verified local accounts store history and usage in PostgreSQL.

## Phases 12–14 · Provider boundaries

| Feature | Verified locally | Required before live use |
| --- | --- | --- |
| Authentication | Verified email, consent, session controls, isolated OTP recovery, Google authorization URL and identity-only scopes | An approved test OAuth client and a live sign-in round trip |
| Account email | Local Mailpit capture and checks on a TLS-only Brevo transport | Sender verification, a free account with no paid upgrades, private configuration and permission for a test message |
| Gmail | Simulated read plus separately tested list and preview parser | A separate approved test mailbox and consent flow, protected token storage, revocation, reviewed server transport and a privacy review |
| Browser and files | Release snapshot and fixture documents, plus existing owner-scoped upload inspection | A separately authorized source, resource limits, output inspection and explicit approval for any data transfer |
| Database, Terminal and API | One sample ticket, sandbox status, fixture health response and simulated writes | Individually scoped operations, named test resources and an approval review for each real integration |

See [account setup](AUTHENTICATION.md). A Google sign-in cannot authorize Gmail. The only mailbox scope considered is [gmail.readonly](https://developers.google.com/workspace/gmail/api/auth/scopes), which Google classifies as restricted. It can expose more than the preview shown. Before any real connection, review applicable verification, assessment, retention and [quota or billing conditions](https://developers.google.com/workspace/guides/quota-pricing). Keep it disabled if any required step exceeds ₹0.

The disconnected connector accepts only the current account, checks consent before and after a request, [lists](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) at most three inbox IDs and [reads](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/get) a short snippet with its ID and labels. No raw MIME, attachments, external links, draft, send, write or forwarding access is implemented. The simulation shares the snippet validator. There is no registered Gmail network transport. A future transport must revalidate the gateway decision inside the transaction before use and keep tokens, message IDs and raw contents out of the client, model and audit logs.

## Phases 15–16 · Release boundary

The isolated browser and database suites use synthetic identities, the test database, Mailpit and a disabled Ollama endpoint. The separate real-inference checks use new temporary workspaces, project Ollama and simulated tools. See [verification instructions](TESTING.md) and [the current record](../PROGRESS.md). These checks do not establish production security, general Tamil accuracy or live provider reliability.

| Candidate | ₹0 feasibility | Decision |
| --- | --- | --- |
| Existing Windows laptop | Local database, Mailpit, gateway and Ollama stay together. The laptop must be on. | Recommended for the working system. Keep services on loopback. |
| [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) | Up to 500 builds per month and 25 MiB per static asset at review time. A separately reviewed static presentation could fit. | No upload. A static presentation cannot run the local gateway or database. |
| [Render Free](https://render.com/docs/free) | A free web service can sleep after 15 minutes of inactivity, local writes are ephemeral and a free PostgreSQL instance expires after 30 days. | Unsuitable for this private, persistent installation. No account or service created. |

A remote server would resolve loopback to itself. It cannot reach this laptop's local Ollama, PostgreSQL or gateway. Do not route around that boundary with public tunnels or port forwarding. Do not publish private configuration, reports, account data, attachments, logs, backups or models. Recheck pricing, privacy, provider approval and current limits before considering any future release.
