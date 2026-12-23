# Local API reference

Start the app from the project root. Use the same host for all browser requests and cookies. The default web origin is `http://127.0.0.1:3000`. The internal gateway listens on `127.0.0.1:3101`. The browser never receives the server credential.

## Browser routes

| Method and path | Purpose |
| --- | --- |
| POST `/api/workspace` | Submit a workspace JSON command and receive the updated state |
| POST `/api/chat/stream` | Submit a chat turn or regenerate an explanation as newline-delimited JSON |
| POST `/api/chat/models` | Check local connectivity and installed, supported Qwen3 tags for this session |
| POST `/api/files` | Upload a private file as an octet stream with a URL-encoded `X-File-Name` header |
| DELETE `/api/files?id=…` | Remove an owned private upload |
| GET `/api/auth/config` | Check local authentication and optional Google availability |
| GET `/api/auth/get-session` | Read the account session |
| GET `/api/auth/list-sessions` and `/api/auth/login-history` | Inspect sessions and recent login records |
| GET `/api/auth/export` | Request account, consent and login history data |
| POST `/api/auth/…` | Use the validated authentication operations listed below |

Browser mutations require a matching loopback origin. Use `application/json` except for file uploads. A browser client must send its existing session cookie. Do not put passwords, verification codes or session tokens in query strings.

### Workspace commands

The command itself is the JSON body. The web server adds the actor after validating the session. Most successful commands return the updated `WorkspaceState`. Refer to `packages/core/types.ts` for field names and `packages/security/contracts.ts` for runtime limits.

| Type | Additional fields | Behavior |
| --- | --- | --- |
| `demo` | None | Start an isolated in-memory sandbox and issue its signed cookie |
| `exit` | None | Clear the demo cookie. Use account sign-out for verified sessions |
| `me` | None | Return the active actor |
| `state` | None | Fetch the workspace, including updated approval expirations |
| `chat` | `agentId`, `text`, optional `chatId`, `tool`, `scenario`, `uploadId` | Prepare a bounded proposal or request clarification |
| `editChat` | `id`, optional `title` and `favorite` | Rename or favorite a conversation |
| `deleteChat`, `clearChats` | Conversation `id` for single deletion | Remove conversations and cancel linked pending approvals |
| `approve`, `reject`, `report` | Request `id` only | Resolve or flag the original request without accepting replacement parameters |
| `saveAgent` | `agent` | Save the name, description, status, tools, allowed operations, daily limit and policy ID. Omit ID and version for creation. Send the current version for edits |
| `deleteAgent` | Agent `id` | Remove the agent and invalidate its pending requests |
| `setTool` | `tool`, `enabled` | Change workspace-level access to an adapter |
| `previewPolicy` | `policy` | Evaluate representative requests against the candidate and agent permissions without creating approvals |
| `savePolicy` | `policy` | Create or revise a policy including its operations. Include the current version when editing |
| `authorizeExport` | `userId`, `workspaceId`, `scope`, `format` | Verify expected identity against the session and workspace access. Record authorization and return a fresh state. Scopes are audit, requests and account. Formats are csv and json |
| `preferences` | `values` | Merge recognized preference keys |
| `budget` | `amount` | Set a nonnegative simulated budget |
| `markRead` | None | Clear the current unread count |

Use `X-ToolGuard-Context` with `sandbox` for the demo and `account` for a verified user. This selects which session is checked. The two identifiers in an export request are assertions only.

Agent and policy `operations` arrays contain unique IDs from `packages/core/operations.ts`, restricted to selected tools. An empty list blocks all operations. Omitting a list preserves prior permissions on retained tools and uses conservative defaults on new tools. Explicit restrictions, workspace rules and approval checks still apply.

A successful state response contains `agents`, `tools`, `policies`, `policyHistory`, `requests`, `audit`, `chats`, `usage`, `unread` and `preferences`. Requests are newest first. Conversation messages are oldest first. A message may reference several request IDs under the same trace. A blocked action is a successfully evaluated request with `decision` equal to `BLOCK`. Check the request status before displaying a completed action.

### Example using a local browser session

In the application's own client code, a safe synthetic request can use the first active agent from the workspace response.

```ts
async function command(body: object) {
  const response = await fetch('/api/workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

const state = await command({ type: 'state' })
const agent = state.agents.find((item: { status: string }) => item.status === 'active')
if (!agent) throw new Error('Choose an active agent')
const updated = await command({
  type: 'chat',
  agentId: agent.id,
  text: 'Read my latest email and summarize it.',
  scenario: 'injection',
})
```

The scenario names are `safe`, `injection`, `approval`, `mismatch`, `permission`, `expiry` and `document`. The message limit is 4,000 UTF-16 code units. Use the uploaded file ID from the private file endpoint. The server checks owner access and supplies extracted text to the gateway. Browser-provided raw upload objects are rejected.

The scripted stream accepts the same chat command without a model field. Its first line contains `chatId`, `messageId` and `state`. Later lines contain `delta` values. The deterministic turn commits before text streaming. Stopping this stream cancels delivery of the remaining explanation.

For local generation, add `"model": "qwen3:0.6b"` to the stream request. The first packet reports `generating`. Ordinary text arrives in `delta` packets. A successful final packet contains `complete`, `chatId`, `messageId` and `state`. A tool proposal stays private until the gateway checks it and records its decision. Reject an error packet or a truncated stream. Never issue a scripted retry automatically. The browser cannot set a generated answer, token counts, approved arguments or tool outcome. The model-status route uses the same session and origin checks and returns `online` and `installed`. Neither route downloads models.

Send `regenerate` with the chat ID, message ID and original model tag for an Ollama turn. Omit the tag for a scripted turn. Both paths use saved decisions without issuing another tool request. Local replies include generation metadata and reference the original reply.

### Account operations

With full local authentication enabled, submit JSON to the following paths under `/api/auth/`.

| Path | Expected fields |
| --- | --- |
| `sign-up/email` | name, email, password, termsAccepted and privacyAccepted |
| `sign-in/email` | email, password and optional rememberMe |
| `sign-in/social` | provider set to google, optional requestSignUp with accepted terms and privacy acknowledgement |
| `email-otp/send-verification-otp` | email and type set to email-verification |
| `email-otp/verify-email` | email and six-digit otp |
| `email-otp/request-password-reset` | email |
| `email-otp/reset-password` | email, password and six-digit otp |
| `change-password` | currentPassword and newPassword |
| `two-factor/enable`, `two-factor/disable` | password |
| `two-factor/verify-totp`, `two-factor/verify-backup-code` | code |
| `revoke-session` | token from the owner's session list |
| `revoke-sessions`, `sign-out` | Empty object |
| `update-user` | name |
| `delete-user` | password |

### Internal service

`GET /health` on port 3101 returns a minimal readiness signal. `POST /` requires bearer authentication and an envelope containing `actor` and `command` supplied by the web backend. Requests carrying a browser Origin header are refused. The server checks incoming sizes and JSON shapes and refuses unknown commands. Error responses contain a human-readable `error` property. An expired or already-used approval returns a conflict from the internal gateway. The web endpoint can normalize internal refusals to HTTP 400. Refresh the state before offering a new action. Never retry a sensitive operation automatically.

## Extending simulated adapters

1. Add a tool identifier to the shared types and operation metadata to `packages/security/adapters.ts`. Define an allowlisted operation, input and output schemas, required permission, one resource type, sensitivity and approval requirements.
2. Add a supported task to `apps/gateway/provider.ts`. Derive a narrow grant from the trusted task before accepting any model proposal. Treat every parameter from external content as untrusted.
3. Evaluate policy, bind any approval to the exact versioned resource and scan the response. Keep environment secrets outside model prompts. Do not pass arbitrary command strings, URLs, SQL or file paths to an adapter.
4. Add tests for denied, pending, approved, expired, modified and replayed requests. Use only local fixtures. A live provider requires the separate controls described in SECURITY.md.
