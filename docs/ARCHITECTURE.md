# Architecture

ToolGuard runs as two loopback processes. No API key is required. All actions are synthetic and the trusted process has no real connector credentials.

```text
Browser → Next App Router → verified user or signed sandbox cookie
            │                        │
            │                     session.ts → loopback gateway
            │                                         │
            │               user scope → proposal → risk + policy
            │                                      │     │     │
            │                                    deny   hold   permit
            │                                            ↓     │
            │                                recheck + consume ↓
            │                                  simulated adapter
            │                                    output scan
            │                    audit and transaction → browser
            ├── Better Auth → tg_web → PostgreSQL
            ├── local email → Mailpit
            └── private extraction worker → inspected text
```

## Boundaries

- The web session derives identity from server-side cookies. The browser can select a guided scenario but cannot submit its own principal, decision, trusted grant, adapter proposal or approval binding.
- A workspace member can manage only an owned workspace. The authenticated gateway checks membership on the PostgreSQL connection. Every scoped query runs inside a transaction with the current user and workspace. An advisory lock serializes concurrent changes. Receipts and audit rows are insert-only to the gateway role.
- The offline demo keeps an isolated workspace in process memory, with an eight-hour cookie, an idle limit, bounded capacity and no account. Sign-in requires the full server. Data in the demo may disappear on restart or eviction.
- Configuration is loaded by the launcher, outside the Next public directory. Inter is bundled locally. CSS custom properties and Motion supply the presentation layer. Native forms, Zod and shared TypeScript contracts avoid an additional form state dependency.
- The workspace uses five-second polling, replacing snapshots by ID. Scripted responses commit before display. Ollama streams ordinary answer text before the gateway commits the final turn. A stop cannot undo an existing decision.
- Uploaded documents have random private identifiers. Only the owner's parsed text can enter the service. The recipient, operation, resource version and scope are server data. The current inspection worker imposes local limits and is not a production OS sandbox.

## Extending the provider

The scripted provider remains the default. Selecting a local model uses the server-side Ollama client in apps/gateway/ollama.ts. The web route performs bounded asynchronous planning outside database locks. It sends an authenticated private result to the gateway after verifying the session again. The gateway checks the latest message ID and recomputes the scope and policy before recording the turn. OllamaProvider in apps/gateway/provider.ts can propose exactly one operation with server-bound parameters. Provider output has no direct access to adapter functions.

The project launcher starts the signed D drive process on loopback with cloud inference disabled and a restricted environment. Keep MODEL_PROVIDER set to demo for initial selection. Verified account preferences, messages and token counts use the existing JSONB columns. No migration is required. See [local release](LOCAL-RELEASE.md).

## Adding an adapter

Declare an operation, permission, input, output and risk metadata in packages/security/adapters.ts. Add its tool, ID, label, example and review requirement to packages/core/operations.ts. The registry consistency test checks that the public catalogue matches the private adapter metadata. Add server-owned scope parsing and map only explicitly authorized operations. Add a harmless fixture. Validate output and capture provenance before feeding data back. Write tests for unknown operations, altered targets, revoked grants and failed execution. Live actions need a transactional outbox worker, provider idempotency and reconciliation before any activation.

