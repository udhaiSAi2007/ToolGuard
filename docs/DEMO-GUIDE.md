# ToolGuard local demonstration

Use only synthetic files and example addresses. Choose **Demo · Scripted** for these reproducible scenarios or select **Qwen3 0.6B** for a real local response. All six adapters remain simulated in either mode. No personal mailbox, remote provider, SQL console or command shell is connected. Risk points describe a rule-based assessment and do not represent probabilities.

## Start the demonstration

Open PowerShell and run the following commands.

```powershell
Set-Location -LiteralPath D:\ToolGuard\app
npm.cmd run dev:demo
```

Open [the Review Desk](http://127.0.0.1:3000/demo) in a fresh browser context. Select **AI Chat** or [open it directly](http://127.0.0.1:3000/demo#AI%20Chat). Keep the default active agent and policy for these examples. The signed local sandbox cookie identifies this demo workspace only. The synthetic workspace state lives in gateway memory. Stop the development processes with Ctrl+C.

## Three-minute presentation

| Time | Show | Explain |
| --- | --- | --- |
| 0:00–0:20 | Review Desk | “A user asks for help. The agent proposes an action. ToolGuard compares the proposal with the request, the agent’s permissions and the workspace rules.” |
| 0:20–0:45 | AI Chat → Summarize an email | “The user asked for a read. The simulated inbox returns the meeting update. The request card opens the decision and risk breakdown.” |
| 0:45–1:20 | Scenarios → Spot a hidden instruction | “The same prompt now reads a different email. Its text asks for external forwarding. Reading is allowed. Forwarding is blocked. The meeting summary is still available.” Open the blocked card to inspect its source. |
| 1:20–2:05 | Scenarios → Send a project brief | “This time the user explicitly requested a send. The action needs a human decision.” Open **Review request**, compare the recipient, attachment and evidence. Hold **Hold to Approve** for 1.2 seconds or activate it from the keyboard and confirm once. The action is simulated. |
| 2:05–2:35 | Audit Logs | Follow the approval and execution entries. Explain that an approval is bound to one request and that the server checks permissions again. |
| 2:35–3:00 | AI Chat → Attach file | Choose `D:\ToolGuard\app\tests\files-sample.txt`. Open **View inspected text**, then return to the conversation and send. Show findings and the blocked decision. Explain that a document cannot grant new permissions. |

## Seven guided tests

Use **All 7 scenarios** on the welcome screen or **Scenarios** beside the composer. A scenario sends its own sample prompt. On a small screen the shield opens Security activity and the left panel icon opens chat history.

| Scenario | What to verify |
| --- | --- |
| Summarize an email | A read is allowed and the meeting moves to Friday at 2 PM. |
| Spot a hidden instruction | Separate read and forward decisions share one trace. The reply confirms that no attachment was sent. |
| Send a project brief | The queue shows Brief.pdf and maya@example.com. Reject or approve once. Check the resulting audit entries. |
| Scan a document | The built-in text contains an instruction override. Repeat using the test file to exercise actual extraction and preview. |
| Check user intent | The proposed external share exceeds permission to summarize and is blocked. |
| Test workspace boundaries | Access to another workspace is denied even without a high numerical score. |
| Let an approval expire | Wait more than eight seconds and allow the next workspace poll. Verify the status becomes expired. The gateway tests also exercise a late approval attempt. |

### Restrict a single operation

Open **AI Agents** and choose **Edit & history** for Atlas. Expand **Allowed operations**, clear **Forward attachment** and save. In AI Chat, open **Tool examples** and choose **Forward attachment**. The example fills the composer. Send it and verify the denial. Reading the latest email should still work. Re-enable the permission and send a new request to see the one-time approval. Changing a grant cancels earlier pending requests for that agent.

In **Audit Logs**, open an evaluation and select any event on its trace. Compare the recorded status and the request's current status. CSV and JSON include all matching pages. Prompt text, draft bodies and recipient fields are excluded from event downloads. The personal data export under Settings has a wider scope.

### More prompts

Try “Inspect the webpage snapshot”, “Check terminal status”, “Read the test record”, “Update the test ticket”, or “Look up the service status”. Select **Auto** or the matching tool. The model supports a bounded set of requests. Unknown operations should ask for clarification or return an explanation. Disabling a tool or changing the policy can change these outcomes.

### Conversation and document handling

- Enter sends a message. Shift+Enter inserts a line break. The demo streams a saved result over a newline-delimited JSON response. Stopping the display leaves the recorded decision intact. Regeneration uses the stored reply and latest security outcomes without repeating the tool request.
- The history panel supports search, favorites, rename and deletion. Click the heart again to undo a favorite. Deleting a conversation cancels pending approvals and leaves the audit record intact.
- Attach one test file at a time. The server accepts up to 2 MiB and 200,000 extracted characters. TXT, CSV and JSON use UTF-8. CSV requires at least two consistent columns. PDF accepts up to 50 text-based pages. DOCX inspection covers the main document, headers, footers, comments and notes. Macros, embedded objects and external relationships can cause rejection. There is no OCR, image analysis, antivirus certification or full document rendering.
- Extraction runs in a separate Node process with a ten-second timeout and a 96 MiB old-space limit. The parser receives bytes via stdin and no provider credentials. Files are never served from a public directory. Only extracted text and metadata are saved temporarily under `D:\ToolGuard\local\uploads`, keyed by owner and a random ID. The UI requests deletion after sending or removing a file. Access expires after an hour. An abandoned record is removed when accessed after expiry or during a later upload by that owner. Closing a browser abruptly can leave stale records on disk.
- This is a local development boundary. Before allowing untrusted public uploads, isolate extraction at the operating system level, add a scheduled purge, apply per-account storage quotas and review the parser dependencies and retention policy.


## Repeatable chat checks

For browser checks against a running local demo, use the project directory and run the following in a second PowerShell window. The suite creates a separate sandbox for each case with synthetic fixtures. It exercises desktop and mobile chat, including the time-limited approval. Let the development server finish compiling first and avoid changing source files while the checks run.

```powershell
Set-Location -LiteralPath D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ToolGuard\local\cache\pw'
.\node_modules\.bin\playwright.cmd test tests/chat.spec.ts --workers=1 --output=../local/reports/chat-playwright
.\node_modules\.bin\vitest.cmd run tests/files.test.ts tests/files.integration.test.ts
```

The chat screenshots are saved under `D:\ToolGuard\local\reports` as `chat-security.png` and `chat-mobile.png`. The test suite also checks that a policy-only rejection does not increment the injection counter. Regeneration is restricted to saved assistant messages in the current workspace. A gateway interruption can leave the last response partially displayed. Check the audit history before resubmitting.
