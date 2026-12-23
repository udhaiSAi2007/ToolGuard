# Threat model for the local gateway

## Assets and trust boundaries

Protect verified account sessions, workspace configuration, user intent, document text, recipient information, pending approvals and the audit history. Use synthetic data for development. Keep private files out of the public web directory.

```mermaid
flowchart LR
  Browser -->|Same-origin command and session| Web[Next.js server]
  Web -->|Owner-bound document lookup| Files[Private files]
  Web -->|Service credential and actor| Gateway[Local gateway]
  Gateway -->|Scoped grant| Model[Demo proposal provider]
  Model -->|Untrusted proposal| Gateway
  Gateway -->|Membership and transaction| DB[(PostgreSQL)]
  Gateway -->|Authorized operation| Adapter[Simulated adapter]
  Adapter -->|Untrusted output| Gateway
  Gateway -->|Public state| Web
```

The browser, generated text and all tool responses are untrusted. The web server owns session verification, extracts the actor and resolves attachment ownership. The gateway owns final authorization. The scripted proposal provider runs inside the gateway process. The optional Qwen model runs in a separate Ollama process with no connector handles. The private result can name one function. Additional parameters or ambiguous calls fail closed. The loopback service is visible to other local programs. A compromised host or malicious administrator is outside this development boundary.

## Threats and controls

| Threat | Local control | Residual risk or follow-up |
| --- | --- | --- |
| Direct or indirect injected instructions | Normalize text, classify the source, inspect outputs and reject scope changes | English rules can miss unfamiliar phrasing and flag benign text. Evaluate multilingual data and additional classifiers separately. |
| Unrequested recipient or broader data retrieval | Exact grant comparison, restricted resource list and exact recipient domains | The demo grammar supports a limited set of synthetic tasks. A live grant must include provider-specific resource identifiers and record sets. |
| Cross-workspace access | Signed demo identity, server actor, membership checks, database row policies and owner-scoped documents | The web service remains trusted. Compromise of the server or its service credential requires incident response. |
| Forged authorization | Strict command schemas, separate server credential, no client-provided risk or payload on approval | Local browser compromise or stolen sessions can still act as their owner. Use step-up authentication for real high-impact actions. |
| Stale approval or changed attachment | Short validity, canonical request binding, configuration invalidation and revalidation | Live adapters would need fresh immutable file-version and destination checks. Uploaded text is inspected locally without external transfer. |
| Concurrent review and replay | Single synchronous demo transaction or PostgreSQL workspace lock, consumed ticket and one receipt per request | A remote side effect cannot participate in a database rollback. Introduce provider idempotency and recovery before external writes. |
| Malicious document | File validation and extraction limits, untrusted-source scanning and separation from the grant | The text scanner cannot guarantee detection of instructions in images, unsupported content or private encodings. Treat extraction failures as blocked. |
| Overload or runaway agents | Request size limits, per-agent rate and daily limits, bounded in-memory sandbox and fixed adapters | Local controls are unsuitable for a public multi-process deployment. Add gateway-wide quotas and separate extraction workers. |
| Sensitive information in logs | Structured events, credential pattern redaction and omission of full source content from audit records | Redaction is best effort. Restrict access to the workspace database, uploaded files, local email and backups. |
| Dependency or host compromise | Local process boundaries, separate database roles, disabled live actions | The local developer identity can read private configuration. Before deployment add service isolation, dependency review, host hardening and independent testing. |

## Regression checks

Run `npm test` and `npm run test:integration` against the isolated local development environment. The gateway suites exercise all ten score boundaries, permission refusal even at zero risk, direct and indirect instruction detection, changed request invalidation, expiry, concurrent approval attempts, ownership isolation and adapter call counts. The PostgreSQL checks use separate synthetic accounts in the test database.

When introducing an adapter, add a test that a blocked or pending request makes zero adapter calls, a test that a valid one-time approval makes exactly one call and a test that a changed resource or grant cancels the prior approval. Check output inspection before any provider can consume a result.

## Incident handling for local development

Stop the web and gateway processes, revoke affected sessions, disable the relevant tool and review event timestamps and trace IDs. Preserve only redacted evidence. Rotate affected local credentials and inspect captured test mail for accidental sensitive input. Rehearse recovery against isolated test data before restoring a workspace. Never rely on a numerical score alone to clear an incident.
