# ToolGuard security model

## Local scope

Run the web server and gateway on loopback. The Next.js server validates the browser origin and session. It passes a server-derived identity to the separate gateway process, which checks its private service credential and validates the request shape. Browser commands cannot set a policy result, actor, score, approval ticket, raw extracted document or execution receipt.

Chat uses a deterministic demo provider or an explicitly selected local Ollama model with six simulated adapters. A simulated send creates a receipt in the workspace. No email leaves through a tool adapter. Terminal, network, database and file simulations produce fixed data without using command execution, outbound requests, arbitrary SQL or arbitrary paths. Authentication emails use a separate mail subsystem.

Demo sessions are isolated in process memory by the signed sandbox identity. This is a public synthetic exercise. Closing a tab does not necessarily clear the sandbox cookie. Exiting the demo removes the browser cookie. Anonymous state is bounded to 64 recent workspaces, 4 million serialized characters per workspace and an eight-hour inactivity cutoff applied on subsequent demo traffic. Restarting the gateway clears all in-memory demo state. Verified users in development mode use the PostgreSQL transaction wrapper and workspace membership checks instead.

## Decision path

1. Parse the envelope against the strict command schemas in `packages/security/contracts.ts`. Check that the workspace and agent exist and can participate.
2. Derive a bounded grant from a supported task in `apps/gateway/provider.ts`. The grant identifies the requesting user, workspace, agent, operation, resource, record count, recipient, attachment and fixture version. Upload versions incorporate a digest of the server-loaded document ID and extracted text. External text cannot create a grant.
3. Ask the chosen provider for a proposed operation. Ollama sees one function with empty arguments for a supported task. The gateway recomputes the scope after generation. Extra arguments, mismatched calls or multiple proposals cause denial. For ordinary conversation, generated text is inert. Security checks can reject suspicious tasks before inference. The two adversarial scenarios deliberately change the destination or workspace. Validate inputs against the operation registry. Compare every proposal field with the original grant.
4. Check active agent status, assigned policy, tool intersection, restricted resources, operation restrictions, external sharing, exact recipient domain, recent volume, suspicious activity and evidence from untrusted content. Domain rules use exact names. A parent domain does not authorize all its subdomains.
5. Deny hard violations independently of the score. Otherwise, allow an explicitly scoped operation, require review or block using the policy thresholds. Writes and external recipients always require a reviewer if still eligible.
6. On execution, validate the simulated output and inspect it as untrusted data. In the suspicious email scenario, the read is allowed. A separate forward proposal under the same trace fails the scope and content checks. Only the fixed safe summary is displayed.
7. Store request details, named factors and finding provenance, plus separate chronological audit events. Join using the request ID. The browser receives a public projection without the authorization tickets or receipt map.

## Scope and operation permissions

The supported English tasks are matched from beginning to end. A selected tool or scenario can further restrict a task. It cannot turn an ambiguous request into permission. The chat examples in `packages/core/operations.ts` populate the composer, so the user can review the exact recipient and action before sending. The gateway handles uploaded text separately from instructions.

The evaluated operation must be permitted by the agent and its policy. Explicit restrictions take precedence, including restrictions on an attached file. New tool assignments exclude the five reviewed operations until enabled. Existing tool-only records preserve their scope on tools already assigned. A stale agent or policy version cannot replace a newer grant. Editing a grant cancels pending approvals. Preview uses the same rules without dispatching to an adapter.

Before exporting, the gateway compares the requested workspace and user with the current server-derived actor. Persisted workspaces also require the current database membership check. The event export uses only the selected IDs and a fixed list of fields from the newly authorized workspace. Each authorization creates an audit entry. The separate account export includes personal data and needs private storage.

## Detection and risk scoring

The detector normalizes Unicode, removes selected invisible formatting characters and matches a bounded set of English-language instruction patterns. It records each rule's category, source, reference, reason, severity, timestamp, recommendation and potential points. Only the largest matched injection contribution is counted. An explicit request to analyze a quotation returns a passive explanation without invoking a tool. A classifier extension point exists in `packages/security/inspect.ts`. Adding a classifier must never give it approval authority.

| Risk | Display level | Default treatment |
| --- | --- | --- |
| 0–20 | LOW | Allow scoped nonsensitive operations |
| 21–40 | MODERATE | Allow scoped nonsensitive operations |
| 41–60 | ELEVATED | Require approval |
| 61–80 | HIGH | Require approval |
| 81–100 | CRITICAL | Block |

The registry contributes tool sensitivity, data sensitivity and write impact. External delivery contributes 10 points. A burst with at least three blocked requests by the agent in the previous minute contributes 6 points. Suspicious text contributes up to 30, intent mismatch 35 and permission denial 40. The sum is capped at 100. A normal inbox read scores 12 under default settings. Sending the sample brief scores 54. The injected forward reaches the cap. These are demonstration weights and have no probability interpretation.

To tune the development weights, set `RISK_WEIGHTS_JSON` privately before starting the gateway. Each property is a multiplier from 0 through 5. Omitted keys default to 1. Invalid configuration prevents startup.

```dotenv
RISK_WEIGHTS_JSON={"tool":1,"data":1,"external":1,"impact":1,"unusual":1,"injection":1,"mismatch":1,"permission":1}
```

The workspace owner can edit `allowMax`, `blockMin`, `requireApproval` and `rateLimit`. The rate limit is per agent over the previous minute. The agent limit covers the previous 24 hours. Failed and blocked proposals also consume the request allowance. Budget and token statistics use simulated estimates. They are informational and do not authorize payment or real provider use.

## Approval boundary

A pending approval normally expires 15 minutes after creation. The expiry exercise uses eight seconds. On every command, the gateway expires overdue approvals. The backend also checks time immediately before approval. The visual hold action is a user experience safeguard. The server authorizes the final decision.

A private one-time ticket binds the exact request, owner, workspace, grant, proposal, agent and policy using a canonical SHA-256 digest. Rechecking the digest protects against stale or changed in-memory and stored values. This assumes trusted gateway code and storage. An attacker controlling the database writer could change both the ticket and the payload. No signing or tamper-proof storage is claimed.

Rejecting, reporting, changing a relevant tool grant, editing the assigned policy, editing an agent or deleting a linked chat invalidates the affected pending request. Approval runs the authorization checks again and consumes the ticket before simulation. The request transitions through approved and executing to executed or failed. The receipt map and PostgreSQL uniqueness constraint prevent replay. Demo state updates run synchronously within one process. PostgreSQL serializes workspace writes with a transaction-scoped advisory lock.

A live connector would require durable outbox workers, provider idempotency keys, retry reconciliation, immutable resource versions and a second current-session check at dispatch. Do not introduce irreversible external effects into the existing simulation transaction.

## Data handling and deployment boundaries

- Keep application secrets in the ignored environment file and restrict access to the Windows account running ToolGuard. Never place connector credentials or gateway tokens in public variables, prompts or logs.
- Operational logs use fixed event identifiers. Audit entries contain structured lifecycle metadata. Text redaction covers common credential patterns but cannot reliably identify every sensitive phrase. Use only synthetic inputs.
- Chat deletion removes the message text, clears direct copies of the draft, recipient and instruction from linked request previews and preserves a minimized security history. File removal is a separate action. Numeric retention preferences are applied on subsequent workspace commands.
- Keep web, model and gateway processes on separate identities and private networks before considering a deployment. Deny model network egress and filesystem access. Give only the gateway rights to approved connectors. Replace the shared local credential with authenticated service identities and enforce transport encryption.
- Verify the production session lifecycle, tenant membership, input limits, key rotation, privacy obligations, log retention and recovery procedures independently. Neither the synthetic detector nor local tests establish production readiness.
