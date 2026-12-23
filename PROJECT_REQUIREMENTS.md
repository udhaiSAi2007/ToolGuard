PROJECT NAME — TOOLGUARD

AI AGENT TOOL-USE FIREWALL

TAGLINE — Secure Your AI. Control Every Action.


============================================================
1. YOUR ROLE AND RESPONSIBILITIES
============================================================

Act as a senior full-stack software engineer, cybersecurity
engineer, AI engineer, database architect, UI/UX designer,
motion designer and quality assurance engineer.

I am building a major professional cybersecurity project
called ToolGuard.

I want you to develop this project completely, starting
from the initial setup and progressing towards a fully
functional, tested application.

This is an important long-term project.

Do not stop after generating a development plan.

Actually create the project structure, write the code,
install required dependencies, configure the application,
implement the features, run tests, identify problems and
fix errors within the authorized local workspace.

Build the project in manageable development phases.

Do not silently skip any requirement.

If any external service, API key, account, installation
or credential is required, explain what I need to do
in simple steps.

Continue implementing independent features while waiting
for external requirements.

Do not claim that a feature is working unless it has
actually been implemented and verified.

Communicate with me in friendly Tanglish.

Keep application content, programming code, database
names and technical documentation in professional English.

Explain complicated technical concepts in simple language.


============================================================
2. IMPORTANT STORAGE RULES
============================================================

My laptop uses Windows.

My primary project location must be:

D:\ToolGuard

Keep all project-controlled files on my D drive.

This includes:

- Frontend source code
- Backend source code
- Database files
- Database migrations
- Node modules
- Project dependencies
- Project-specific package caches
- Uploaded files
- Images
- Icons
- Fonts
- Animations
- Temporary project files
- Application logs
- Database backups
- Test results
- Screenshots
- Documentation
- Build output
- Environment configuration files
- Local development tools where supported

Do not silently create another project on my C drive.

Do not modify unrelated files on my laptop.

Do not delete existing projects.

Do not move existing Windows system folders.

Do not change system-wide environment variables unnecessarily.

If a system-managed component requires storage outside D,
explain the reason before making any substantial changes.

Use the following suggested folder structure.

D:\ToolGuard\
    app\
        apps\
            web\
            gateway\
        packages\
            core\
            database\
            security\
            ui\
        public\
        assets\
        tests\
        docs\
        scripts\
        package.json
        .env.example
        .gitignore
        README.md
        PROGRESS.md

    local\
        database\
        uploads\
        backups\
        logs\
        cache\
        mail\
        reports\
        temporary\

    references\
    documentation\

Adjust the structure where necessary for framework
compatibility while keeping everything organized.

Never include database files, API keys, passwords,
private uploads or credentials in version control.

Do not automatically publish my source code to GitHub.

Do not deploy the application publicly without my
explicit permission.


============================================================
3. PROJECT OVERVIEW
============================================================

ToolGuard is an AI Agent Security Platform designed to
protect AI agents from malicious tool interactions,
prompt injection attacks, indirect prompt injection,
unauthorized operations and data exfiltration.

ToolGuard operates as an intelligent security middleware
between an AI agent and external tools.

Supported tool categories will include:

- Gmail
- Web browsers
- File systems
- Databases
- Terminals
- Cloud storage
- Third-party APIs
- Document processing tools
- AI agent frameworks

Every requested tool interaction must pass through
the ToolGuard security gateway.

The system must inspect, analyze, verify, authorize,
monitor and record tool actions before execution.

The primary goal is to allow users to interact with
AI naturally while ToolGuard protects their data and
controls sensitive operations.

A normal user should be able to use ToolGuard similarly
to a modern conversational AI application.

Security checks should happen automatically in the
background.

Users should receive clear explanations whenever an
action is blocked or requires approval.


============================================================
4. MAIN PROJECT OBJECTIVES
============================================================

The platform must provide the following capabilities.

1. Direct prompt injection detection.

2. Indirect prompt injection detection.

3. Malicious instruction detection inside emails,
   websites, documents and uploaded files.

4. User intent verification.

5. Unauthorized action detection.

6. Data leakage prevention.

7. Risk scoring for every tool request.

8. Zero Trust policy enforcement.

9. Human approval for sensitive operations.

10. Real-time security monitoring.

11. AI agent management.

12. Secure authentication and account management.

13. Complete security audit logging.

14. Configurable security policies.

15. Tool permission management.

16. Security analytics and reporting.

17. Responsive and accessible premium UI.

18. Safe testing environment with simulated tools.

19. Workspace-level data isolation.

20. Transparent explanations of security decisions.


============================================================
5. TECHNOLOGY STACK
============================================================

Use stable, compatible and currently supported versions.

Recommended frontend:

- Next.js using App Router
- React
- TypeScript with strict mode
- Tailwind CSS
- CSS variables
- Motion for React
- Lucide icons
- Accessible UI components
- Recharts or accessible SVG charts
- React Hook Form
- Zod validation
- TanStack Query where appropriate

Recommended backend:

- Node.js with TypeScript
- Next.js authenticated server endpoints
- Separate trusted security gateway service
- REST APIs
- Server-Sent Events or WebSockets where appropriate
- Structured logging
- Server-side input validation

Database:

- PostgreSQL
- Drizzle ORM
- Version-controlled database migrations
- PostgreSQL Row-Level Security where appropriate

Authentication:

- Better Auth
- Email and password authentication
- Email verification
- Email OTP
- Google OAuth when configured
- Session management
- Optional two-factor authentication

Email development:

- Mailpit for local email testing
- Configurable SMTP for real email delivery

Testing:

- Vitest
- API integration tests
- Playwright
- Accessibility testing
- Security regression tests

Use a modular architecture.

Avoid unnecessary dependencies.

Use a separate Python FastAPI service later only if
advanced machine learning or model inference requires it.

Redis may be introduced later if caching, distributed
rate limiting or background processing requires it.

Do not introduce unnecessary paid services.

Explain why any significant technology change is needed.


============================================================
6. COMPLETE UI DESIGN REQUIREMENTS
============================================================

This section is extremely important.

I want a premium, modern AI cybersecurity application
with a sophisticated dark transparent glassmorphism UI.

The UI should look like a professionally designed
enterprise AI dashboard.

If I attach a screenshot, inspect it carefully and use
the dashboard inside that screenshot as the main visual
reference.

Ignore Instagram interface elements, mobile status bars,
social media icons, usernames and unrelated overlays.

Recreate the application layout using real functional
components.

Do not use the screenshot as the application background.

The interface must be interactive and responsive.

Use ToolGuard branding throughout the application.

Do not use the original reference product name.


============================================================
7. OFFICIAL DESIGN SYSTEM
============================================================

Use three main brand color families.

PRIMARY COLOR

Deep charcoal black.

Suggested values:

#101314
#141718
#191C1E

SECONDARY COLOR

Mint green and emerald green.

Suggested values:

#57F5AC
#46E6A0
#35C98A

THIRD COLOR

Soft white and light grey.

Suggested values:

#F4F6F5
#D8DEDB
#B8C2BF

Use additional semantic warning and danger colors only
where necessary for clear security communication.

Do not use a bright white application background.

Do not use purple or blue as the main theme.

Do not use colorful rainbow gradients.

Do not add mountain illustrations or forest scenery.

The primary design must be dark, transparent, elegant
and professional.


============================================================
8. TRANSPARENT GLASSMORPHISM EFFECT
============================================================

Create a realistic transparent glass effect similar to
the dashboard reference.

Use:

- Dark transparent panels
- Backdrop blur
- Soft glass reflections
- Subtle light diffusion
- Transparent sidebar
- Floating glass cards
- Thin translucent borders
- Soft mint-green highlights
- Ambient background lighting
- Layered shadows
- Rounded corners
- Smooth surface transitions

Suggested starting CSS values:

background: rgba(26, 29, 31, 0.66);

backdrop-filter: blur(22px);

-webkit-backdrop-filter: blur(22px);

border: 1px solid rgba(255, 255, 255, 0.14);

border-radius: 16px;

box-shadow: 0 8px 32px rgba(0, 0, 0, 0.22);

The main application shell can use a 22px to 26px
border radius.

Use a subtle mint-colored outer border.

Create a dark abstract background behind the glass
components.

The background should include soft, flowing smoke-like
light patterns and subtle reflections.

These background details must be visible through the
glass panels.

The glass effect must use real transparency and blur.

Keep foreground text fully opaque and readable.

Provide a reduced transparency option.

Provide fallback styling for devices that do not
support backdrop filters.

Optimize rendering performance.

Avoid excessive glow and continuous distracting motion.

The final UI should feel premium, lightweight and smooth.


============================================================
9. TYPOGRAPHY AND ICONS
============================================================

Use a modern professional font such as:

- Inter
- Geist
- Manrope

Choose one primary font family and maintain consistency.

Use:

- Clear heading hierarchy
- Medium-weight labels
- Readable body text
- Tabular numbers for statistics
- Consistent spacing
- Proper alignment
- Clean outline icons
- Accessible text contrast

Use Lucide icons or another consistent licensed icon set.

Create a unique ToolGuard logo using a minimal shield
symbol with mint-green branding.

The logo should work at favicon size, sidebar size and
landing-page size.

Avoid unnecessary emoji inside the professional UI.


============================================================
10. MAIN APPLICATION LAYOUT
============================================================

Create a desktop dashboard inspired by my approved
reference design.

The dashboard must have:

1. Left navigation sidebar.
2. Top navigation toolbar.
3. Main content area.
4. Overview statistics.
5. Security analytics.
6. Pending approval queue.
7. Action preview.
8. Security evidence panel.

The layout should remain clean and well organized.

Use an 8px spacing system where practical.

Use consistent card spacing between 12px and 20px.

The complete layout should adapt to different desktop
screen sizes without unnecessary horizontal scrolling.


============================================================
11. LEFT SIDEBAR
============================================================

Create a transparent dark sidebar.

Include:

- ToolGuard logo
- ToolGuard brand name
- Workspace selector
- Overview
- Review Desk
- Approval Queue
- AI Chat
- Security Events
- Audit Logs
- AI Agents
- Connected Tools
- Usage and Budgets
- Security Policies
- Settings
- User profile
- Logout
- Collapse sidebar button

The active navigation item should have a smooth
light-colored sliding selection pill.

Use mint-green notification indicators.

Show pending approval counts.

Support sidebar collapse and expansion.

Collapsed mode should display icons with tooltips.

Navigation transitions should be smooth.

Remember the user's sidebar preference.

On mobile, convert the sidebar into an animated drawer.


============================================================
12. TOP NAVIGATION BAR
============================================================

Include:

- Breadcrumb navigation
- Current page name
- Expandable global search
- Ctrl + K keyboard shortcut
- Notification bell
- Settings icon
- Connection status
- User profile menu
- Ask AI button

Search should support:

- Chats
- Security events
- Pending approvals
- AI agents
- Connected tools
- Audit logs
- Security policies

Search results must respect user permissions.

Provide keyboard navigation and smooth search expansion.


============================================================
13. REVIEW DESK DASHBOARD
============================================================

This should be the main visual dashboard.

Page heading:

Review Desk

Subtitle:

Review and resolve tool requests from your AI agents.

Display a connection status indicator and a
Usage and Budgets button.

FIRST ROW — STATISTICS

Create five compact glass cards.

Card 1 — Pending Review

Example value: 14

Use a soft white background with dark typography.

Include a miniature bar chart.

Card 2 — Unread Security Alerts

Example value: 32

Use a dark transparent glass surface.

Include a small mint-green chart.

Card 3 — Tokens Used

Example value: 8.4M

Include a small line graph.

Card 4 — Auto-approved Requests

Example value: 92.9%

Use a mint-green background with dark typography.

Include a dot matrix or small analytical graphic.

Card 5 — Budget Used

Example value: $612 / $850

Include an animated progress bar.

These numbers are sample data for the demonstration.

Replace them with actual calculated values whenever
the real system is connected.

Clearly identify simulated data.

SECOND ROW — ANALYTICS

Create three transparent analytics panels.

Panel 1 — Review Trend

Include:

- Animated line graph
- Vertical bar chart
- Last seven days
- Date range selector
- Interactive tooltips
- Filterable results

Panel 2 — Review Results

Include a donut chart.

Example data:

Approved: 86
Pending: 14
Blocked: 9
Total: 109

Include a synchronized legend and counts.

Panel 3 — Work by Agent

Include:

- Agent avatars
- Agent names
- Horizontal segmented progress bars
- Approved actions
- Pending actions
- Blocked actions
- Total requests

THIRD ROW — REVIEW WORKSPACE

Create three adjacent glass panels.

Panel 1 — Pending Queue

Display:

- Agent avatar
- Agent name
- Requested action
- Tool name
- Risk level
- Time
- Approval status

The selected item should use a mint-green background.

Panel 2 — Draft Preview

Display:

- Requested operation
- Original user instruction
- AI-generated action
- Tool information
- Intended recipient
- Target resource
- Attachment details
- Risk score
- Risk explanation
- Reject button
- Hold to Approve button

Panel 3 — Evidence

Provide three animated tabs:

- Overview
- Sources
- History

Include:

- Original request
- Security findings
- Source references
- Content provenance
- Permission information
- Policy decision
- Explanation of why the action was requested
- Small relationship diagram where useful

Selecting a different queue item must update the
preview and evidence panels together.

All displayed controls must work.


============================================================
14. AI CHAT INTERFACE
============================================================

The AI Chat interface must feel like a modern
conversational AI application.

Users should be able to interact naturally with AI.

Create a three-column desktop layout.

LEFT SIDE

- New Chat
- Chat History
- Search Chats
- Favorite Chats
- Rename Chat
- Delete Chat
- Settings
- Model selector
- Agent selector

CENTER AREA

- Welcome screen
- Suggested prompts
- User messages
- AI responses
- Streaming response support
- Markdown formatting
- Syntax-highlighted code blocks
- Copy response
- Regenerate response
- Stop generation
- File attachment preview
- Multiline message input
- Send button
- Tool selection button

RIGHT SIDE

Create a collapsible Security Activity panel.

Show:

- Protection status
- Current tool request
- Security scan status
- Requested operation
- Risk score from 0 to 100
- Animated risk indicator
- Allowed actions
- Blocked actions
- Pending approvals
- Detected prompt injections
- Security explanation
- View full details
- Open audit log

Provide sensible empty states.

Support Enter to send and Shift+Enter for a new line.

Support mobile layouts.

Do not claim to use a real AI model unless a real
provider is configured.

When no model is configured, provide a clearly labeled
interactive demonstration with realistic scenarios.


============================================================
15. PREMIUM ANIMATIONS AND MICRO-INTERACTIONS
============================================================

THIS IS A HIGH-PRIORITY REQUIREMENT.

Every meaningful interactive element must provide
immediate visual feedback.

The application should feel responsive, smooth and
professionally animated.

Use Motion for React, CSS transitions and appropriate
spring animations.

Create reusable animation components.

Implement all ten animation styles below.


ANIMATION 01 — TOGGLE SQUASH

Use this for:

- Security switches
- Notification preferences
- Privacy settings
- Agent enable and disable controls
- Tool permissions
- Appearance preferences

The toggle thumb should slightly compress when pressed
and spring smoothly into its new position.

Return to the previous state if saving fails.


ANIMATION 02 — HOLD TO CONFIRM

Use this for sensitive actions.

Examples:

- Approving an email send
- Confirming a sensitive file operation
- Approving external data sharing
- Removing a connection
- Confirming account deletion

Use an animated progress fill while holding the button.

Suggested hold duration: 1.2 seconds.

Releasing early should cancel the action.

Cancel on pointer cancellation, focus loss or Escape.

Provide a separate accessible confirmation dialog for
keyboard and assistive technology users.

Never approve an operation merely because an animation
finished.

Final authorization must happen on the server.


ANIMATION 03 — MAGNETIC BUTTON

Use subtle magnetic hover movement on:

- Ask AI
- Get Started
- New Chat
- Safe primary actions

Limit the visual movement to approximately 3px.

Return smoothly to the original position.

Do not move destructive or sensitive approval controls.


ANIMATION 04 — TAB PILL GLIDE

Use a sliding active indicator on:

- Sidebar navigation
- Evidence panel tabs
- Settings tabs
- Security filters
- Authentication tabs
- Dashboard period filters

The active background pill should glide smoothly
between selected items.

Support keyboard navigation.


ANIMATION 05 — SKELETON HANDOFF

Use skeleton loading for:

- Dashboard analytics
- Chat history
- Security events
- Approval queue
- Agent lists
- Data tables
- AI response loading

Skeleton dimensions should match the final content.

Crossfade smoothly into loaded content.

Avoid layout shifts and unnecessary artificial delays.


ANIMATION 06 — BUTTON TO PROGRESS

When submitting a form:

- Transform the button into a loading state.
- Display real progress when available.
- Prevent duplicate submissions.
- Show a success checkmark when completed.
- Display a recoverable error state when failed.

Use this for login, signup, OTP verification, file
uploads, settings updates and connection requests.


ANIMATION 07 — ORIGIN-AWARE MENU

Dropdown menus should animate from their trigger.

Use this for:

- Profile menus
- Workspace selector
- Notification panel
- Model selector
- Tool selector
- Context menus
- Action menus

Automatically adjust menu direction near viewport edges.

Support outside-click dismissal and Escape.


ANIMATION 08 — SEARCH EXPAND

The search input should expand smoothly when selected.

Support Ctrl + K.

Animate the search palette and results.

Support keyboard selection.

Use a full-screen search dialog on small mobile devices.


ANIMATION 09 — VELOCITY TILT

Use subtle pointer-based perspective movement on
selected dashboard statistic cards.

Maximum tilt should be approximately 2 degrees.

Return smoothly to neutral when the pointer leaves.

Disable on touch devices and reduced-motion mode.

Do not apply tilt to forms, tables or sensitive controls.


ANIMATION 10 — LIQUID HEART

Use a liquid-fill animation when:

- Favoriting a conversation
- Saving a prompt
- Adding an item to favorites

Include a subtle spring effect.

Support removing favorites and undo where appropriate.

Do not use this effect for security decisions.


ADDITIONAL MICRO-INTERACTIONS

- Button press compression
- Soft hover highlights
- Animated notification badges
- Sidebar expansion
- Modal entrance and exit
- Page transition effects
- Animated chart drawing
- Animated progress indicators
- Chat message entrance
- Smooth scroll to new messages
- Dropdown transitions
- Toast notification animations
- Copy confirmation animation
- File upload progress
- Drag and drop highlights
- OTP input focus transitions
- Success checkmark animations
- Subtle security scan indicators
- Animated risk score changes

Recommended animation timing:

Button press: 80 to 120 milliseconds
Hover: 150 to 200 milliseconds
Menu: 160 to 240 milliseconds
Card transition: 200 to 300 milliseconds
Page transition: 220 to 350 milliseconds
Modal: 200 to 300 milliseconds

Target smooth performance on normal laptops.

Prefer opacity and transform animations.

Avoid unnecessary animation loops.

Respect prefers-reduced-motion.

Provide a Reduce Motion option in Settings.

Animations must never interfere with accessibility,
performance or security.


============================================================
16. AUTHENTICATION SYSTEM
============================================================

Implement a complete authentication system.

Create the following pages:

- Landing page
- Login
- Signup
- Email verification
- Forgot password
- Reset password
- Account settings
- Session management
- Two-factor authentication setup

SIGNUP PAGE

Include:

- Full name
- Email address
- Password
- Confirm password
- Password visibility toggle
- Password strength indicator
- Terms of Service agreement
- Privacy Policy acknowledgement
- Create Account button
- Continue with Google when configured
- Already have an account link

Validate all inputs on both client and server.

Use a maintained authentication library.

Never store plaintext passwords.

EMAIL VERIFICATION

Implement six-digit email OTP verification.

Include:

- Six OTP input boxes
- Auto-focus
- Paste support
- Automatic movement between fields
- Resend OTP
- Countdown timer
- Change email option
- Verification success animation
- Invalid code error state

Recommended default OTP expiration: 5 minutes.

Recommended resend cooldown: 60 seconds.

Limit failed verification attempts.

Prevent OTP reuse.

Protect OTP storage.

Require verified email before granting protected
application access.

Do not allow a frontend-only verification bypass.

LOGIN PAGE

Include:

- Email
- Password
- Show or hide password
- Remember session option
- Forgot password
- Login
- Google authentication when configured

ACCOUNT SECURITY

Implement:

- Secure session cookies
- Session expiration
- Logout
- Logout from all devices
- Session listing
- Password reset
- Password change
- Optional two-factor authentication
- Login rate limiting
- Suspicious login notifications
- Session revocation
- Secure account deletion

Prevent account enumeration.

Do not store authentication secrets in localStorage.


============================================================
17. DATABASE SETUP
============================================================

Use PostgreSQL as the main database.

I want my development database stored locally on D.

Guide me step by step.

First check whether PostgreSQL is already installed.

If it is unavailable, instruct me to download it from:

https://www.postgresql.org/download/windows/

Explain the installation process in Tanglish.

Required components:

- PostgreSQL Server
- pgAdmin 4
- Command Line Tools

Suggested installation directory:

D:\ToolGuard\local\PostgreSQL

Suggested database data directory:

D:\ToolGuard\local\database

Default development configuration:

Host: 127.0.0.1
Port: 5432
Database: toolguard_dev

Testing database:

toolguard_test

If port 5432 is already in use, identify an available
port and update the configuration.

Never overwrite an existing PostgreSQL installation
or database cluster.

Verify the active database and data directory.

Create documented database bootstrap scripts.

Create separate least-privilege database roles.

Do not run the application with PostgreSQL
administrator privileges.

Create database migrations.

Create safe development seed data.

Create backup and restore documentation.

Use an isolated database for automated tests.

Never reset a database containing my real data.


============================================================
18. DATABASE TABLES
============================================================

Design a normalized relational database.

Include the following logical tables or equivalent
auth-library-managed tables.

1. users

- id
- full_name
- email
- email_verified
- avatar_url
- account_status
- created_at
- updated_at

2. accounts

- Authentication provider
- Provider account identifiers
- Protected credential references

3. sessions

- Session identifier
- User reference
- Expiration
- Revocation information

4. verification_challenges

5. workspaces

6. workspace_members

7. roles

8. permissions

9. ai_agents

10. agent_permissions

11. connected_tools

12. tool_permission_grants

13. security_policies

14. policy_versions

15. conversations

16. messages

17. uploaded_files

18. trusted_user_intents

19. content_sources

20. tool_requests

21. prompt_injection_findings

22. risk_assessments

23. risk_contributions

24. policy_decisions

25. approval_requests

26. approval_history

27. execution_attempts

28. security_events

29. audit_logs

30. notifications

31. notification_preferences

32. user_preferences

33. token_usage

34. budget_limits

35. favorite_items

36. legal_documents

37. user_consents

38. account_deletion_requests

39. data_export_requests

40. execution_outbox

Define proper relationships, foreign keys,
constraints, unique identifiers and indexes.

Use UTC timestamps.

Display local time based on the user's time zone.

Implement workspace isolation.

Use PostgreSQL Row-Level Security where appropriate.

Prevent users from accessing another user's records.

Add database transactions for critical decisions.

Prevent duplicate approvals and duplicate execution.

Do not expose database administrator credentials
to the browser or AI model.


============================================================
19. EMAIL DELIVERY SYSTEM
============================================================

Implement working email templates for:

- Welcome email
- Email verification OTP
- Password reset
- Security alert
- New login notification
- Approval request notification
- Account deletion confirmation

Use Mailpit for local development.

Official installation information:

https://mailpit.axllent.org/docs/install/

Suggested local configuration:

SMTP_HOST=127.0.0.1
SMTP_PORT=1025

Local email inbox:

http://127.0.0.1:8025

Store local development mail data on D where supported.

Clearly explain that Mailpit captures test emails
locally and does not deliver them to a real inbox.

For production email delivery, prepare support for
a configurable SMTP provider.

Explain how to configure real email credentials later.

Never hardcode private SMTP passwords.

Do not send real emails without explicit configuration
and authorization.


============================================================
20. AI AGENT ARCHITECTURE
============================================================

Implement the following logical architecture.

User
  ->
AI Agent
  ->
Tool Request Interceptor
  ->
Security Analysis Engine
  ->
Intent Verification Engine
  ->
Risk Assessment Engine
  ->
Zero Trust Policy Engine
  ->
Decision
  ->
Human Approval when required
  ->
Trusted Tool Executor
  ->
Tool Response Inspection
  ->
Audit Logging
  ->
User Interface

Every tool request must be evaluated through the
security gateway.

The AI agent must not possess unrestricted direct
access to external tools.

Separate the AI model runtime from trusted execution.

Keep connector credentials inside trusted server-side
components.

Do not allow the AI model to grant itself permissions.

Do not allow the AI model to approve its own requests.

Do not trust risk scores submitted by the AI agent.

Do not allow frontend requests to bypass authorization.

Use strict typed request schemas.

Use an allowlist of permitted operations.

Reject unknown tools and unsupported operations.

Validate permissions on every request.

Document the deployment isolation required to prevent
direct access outside the gateway.

Do not claim absolute security or guaranteed prevention.


============================================================
21. PROMPT INJECTION DETECTION ENGINE
============================================================

Develop a defensive security analysis module capable
of identifying suspicious instructions.

Detect:

- Direct prompt injection
- Indirect prompt injection
- Instruction override attempts
- System prompt extraction attempts
- Unauthorized tool invocation
- Data exfiltration instructions
- Suspicious instructions embedded in emails
- Malicious instructions inside documents
- Suspicious webpage instructions
- Attempts to manipulate security decisions
- Attempts to override trusted user intent

Separate trusted instructions from untrusted data.

Supported content sources should include:

- User messages
- Email messages
- Webpage content
- PDF text
- Uploaded documents
- Tool responses
- External API responses

Preserve source provenance.

Each detected finding should contain:

- Detection identifier
- Attack category
- Detection reason
- Source type
- Source reference
- Severity
- Risk contribution
- Recommended action
- Timestamp

Use deterministic detection rules and configurable
analysis patterns.

Prepare an optional classifier interface for advanced
AI-based security analysis.

Never rely solely on keyword matching or an AI model
for authorization.

Treat suspicious external content as untrusted data.

Allow safe analysis of quoted suspicious content.

Protect raw sensitive content from unnecessary logging.


============================================================
22. USER INTENT VERIFICATION ENGINE
============================================================

This is one of the most important project modules.

Compare the AI agent's proposed action against the
original trusted user request.

Capture and preserve the user's approved scope.

Verify:

- Original request
- Requested tool
- Requested operation
- Resource identifier
- Requested data
- Intended destination
- Intended recipient
- Existing permissions
- Potential side effects
- Number of records being accessed
- Previous actions within the task

Example scenario:

Original user request:

"Read my latest email and summarize it."

Proposed AI action:

"Read the email and forward all attachments to an
external email address."

Expected decision:

BLOCK

Reason:

The user authorized reading and summarization.
The user did not authorize forwarding attachments.

The system must detect:

- Intent mismatch
- Permission expansion
- Unexpected recipient
- Unauthorized data transfer
- Unexpected file access
- Unapproved side effects
- Excessive data collection

If the user intent is ambiguous, request clarification
before executing a sensitive operation.

Use structured, server-controlled authorization grants.

Untrusted tool content must never create new permissions.


============================================================
23. RISK SCORING ENGINE
============================================================

Every tool request must receive an explainable
risk score from 0 to 100.

Use the following risk levels exactly.

0 to 20       LOW
21 to 40      MODERATE
41 to 60      ELEVATED
61 to 80      HIGH
81 to 100     CRITICAL

Evaluate factors including:

- Prompt injection indicators
- Intent mismatch
- Tool sensitivity
- Permission violations
- Data sensitivity
- External destinations
- Unusual behavior
- Destructive impact
- Previous suspicious activity

Suggested initial development weights:

Tool sensitivity: 0–15
Data sensitivity: 0–15
External destination: 0–10
Unusual behavior: 0–10
Destructive impact: 0–20
Injection evidence: 0–30
Intent mismatch: 0–35
Permission violation: 0–40

Normalize and cap the final score at 100.

Avoid double-counting the same evidence.

Store the individual risk contributions.

Display a human-readable explanation of the score.

Make weights and decision thresholds configurable.

Treat the suggested weights as development defaults.

Do not present these scores as scientifically
calibrated probabilities.

Implement an animated risk gauge and progress indicator.

Display the reasoning behind every decision.

Critical policy violations must be blocked regardless
of the calculated numerical score.


============================================================
24. ZERO TRUST POLICY ENFORCEMENT
============================================================

Implement a default-deny security model.

Each action must pass independent authorization checks.

Provide three main decisions.

ALLOW

The action is explicitly authorized, matches the
trusted user intent and satisfies the active policy.

BLOCK

The action violates security policies, exceeds the
authorized scope or contains a critical violation.

REQUIRE_APPROVAL

The action is permitted in principle but requires
explicit human authorization before execution.

Initial configurable decision thresholds:

0–40
Allow only explicitly permitted nonsensitive operations.

41–80
Require human approval for otherwise permitted actions.

81–100
Block.

Always block hard policy violations, including:

- Unauthorized recipients
- Missing permissions
- Confirmed intent mismatch
- Unauthorized data disclosure
- Cross-workspace access
- Execution of injected instructions
- Attempts to bypass security controls

An approval cannot override a hard security denial.

Validate:

- User identity
- Agent identity
- Workspace membership
- Tool permission
- Operation permission
- Target resource
- Data classification
- Destination
- Policy version
- Session validity
- Request parameters

If a required security service is unavailable,
fail safely and prevent unauthorized execution.


============================================================
25. HUMAN APPROVAL SYSTEM
============================================================

Create a dedicated Approval Center.

Sensitive operations may include:

- Sending an email
- Forwarding attachments
- Sharing files externally
- Modifying database records
- Deleting information
- Changing tool permissions
- Accessing confidential data

Display:

- Request ID
- Requesting AI agent
- Original user request
- Proposed action
- Target resource
- Recipient
- File details
- Risk score
- Security findings
- Reason approval is required
- Expiration timer

Include:

- Hold to Approve
- Reject
- View Full Details
- View Evidence
- Report Suspicious Activity

Approval states:

- Pending
- Approved
- Rejected
- Expired
- Cancelled
- Executing
- Executed
- Failed

Bind every approval to the exact requested action.

Include the original payload, destination, file version,
request ID, user, agent, workspace and policy version.

Use short-lived, one-time approval records.

Any modification to the approved action must invalidate
the previous approval.

Prevent approval replay.

Prevent duplicate execution.

Revalidate permissions before execution.

Record every approval and rejection in audit logs.


============================================================
26. TOOL INTEGRATIONS
============================================================

Build a modular tool adapter architecture.

Initial integrations:

1. Gmail
2. Browser
3. File System
4. Database
5. Terminal
6. Third-party APIs

Start with safe simulated adapters using synthetic
development data.

Each adapter must declare:

- Tool identifier
- Supported operations
- Required permissions
- Input schema
- Output schema
- Sensitivity
- Risk factors
- Authorization requirements

Gmail simulation:

- List emails
- Read email
- Summarize email
- Create draft
- Inspect attachment
- Simulate sending
- Simulate forwarding

Browser simulation:

- Inspect provided webpage snapshots
- Extract text
- Summarize content
- Detect suspicious instructions

File simulation:

- Read authorized test files
- Analyze documents
- Preview file content
- Check access permissions

Database simulation:

- Read approved test records
- Display authorized results
- Simulate changes requiring approval

Terminal simulation:

- Display predefined safe demonstration operations
- Show authorization results
- Do not provide unrestricted command execution

Prepare interfaces for future real integrations.

Do not automatically connect my personal Gmail account.

Do not execute live external writes by default.

Do not enable arbitrary shell commands, unrestricted
SQL queries or unrestricted filesystem access.

For future real integrations, implement minimum OAuth
scopes, secure credential handling and explicit consent.


============================================================
27. REAL-TIME SECURITY MONITORING
============================================================

Create a real-time security monitoring dashboard.

Display:

- Total tool requests
- Allowed actions
- Blocked actions
- Pending approvals
- Prompt injection detections
- Intent mismatch detections
- Data leakage alerts
- Active AI agents
- Connected tools
- Average risk score
- High-risk operations
- Security event timeline

Include interactive charts.

Support:

- Today
- Last 7 days
- Last 30 days
- Custom date range

Add filtering by:

- Agent
- Tool
- User
- Decision
- Severity
- Risk level
- Date
- Attack category

Use authenticated Server-Sent Events, WebSockets or
suitable polling for live updates.

Implement reconnection and event deduplication.

Never leak one workspace's security events to another.


============================================================
28. AUDIT LOG SYSTEM
============================================================

Record the complete lifecycle of security decisions.

Each audit record should include:

- Unique event ID
- Request ID
- Trace ID
- Timestamp
- Workspace
- User
- Agent
- Requested tool
- Requested operation
- Target resource
- Risk score
- Risk factors
- Security findings
- Policy version
- Final decision
- Approval information
- Execution status
- Failure information

Create a searchable and filterable Audit Logs page.

Include:

- Pagination
- Date filters
- Severity filters
- Decision filters
- Event details drawer
- Timeline view
- Permission-controlled CSV export
- Permission-controlled JSON export

Use append-only audit permissions where practical.

Prevent ordinary users from editing historical logs.

Redact passwords, credentials, OTPs, private tokens and
sensitive content.

Do not log complete confidential documents or emails
without a specifically authorized requirement.


============================================================
29. AI AGENT MANAGEMENT
============================================================

Create a dedicated AI Agents page.

Provide:

- Create agent
- Edit agent
- Pause agent
- Resume agent
- Disable agent
- Delete agent with confirmation
- Assign tools
- Assign permissions
- Assign security policies
- Configure usage limits
- View agent activity
- View risk history

Display agent information:

- Agent name
- Avatar
- Description
- Current status
- Assigned model
- Connected tools
- Total requests
- Blocked requests
- Pending approvals
- Last activity

Agent permissions must be enforced by the backend.


============================================================
30. SECURITY POLICY MANAGEMENT
============================================================

Create a dedicated policy management interface.

Allow authorized administrators to configure:

- Allowed tools
- Restricted tools
- Allowed operations
- Restricted operations
- Resource permissions
- Allowed recipient domains
- External sharing restrictions
- Sensitive data classifications
- Human approval requirements
- Risk thresholds
- Rate limits
- Agent-specific permissions
- Workspace-specific policies

Include:

- Create policy
- Edit policy
- Enable or disable policy
- Policy version history
- Policy preview
- Policy simulation
- Restore previous policy after confirmation

Validate policy configurations before activation.

Show potential effects before saving significant changes.

Maintain an audit record of policy modifications.


============================================================
31. FILE UPLOAD SYSTEM
============================================================

Support safe development file uploads.

Initial formats:

- PDF
- TXT
- DOCX
- CSV
- JSON

Implement:

- Drag and drop
- File selection
- File preview
- Upload progress
- File removal
- File size limits
- File type validation
- Content extraction
- Prompt injection inspection
- Security status display

Store private files outside the public web directory.

Use randomized storage identifiers.

Validate actual file content and type.

Prevent unauthorized file access.

Process untrusted documents with resource limits.

Reject unsupported or unsafe content.

Do not execute uploaded scripts or macros.

Do not automatically load remote resources embedded
inside uploaded documents.

Show the user what was actually inspected.


============================================================
32. SETTINGS PAGE
============================================================

Create a professional settings interface.

Sections:

PROFILE

- Name
- Profile picture
- Email
- Account information

APPEARANCE

- Dark theme
- Optional light theme
- Glass transparency
- Reduce transparency
- Animation intensity
- Reduce motion
- Sidebar preferences

SECURITY

- Change password
- Two-factor authentication
- Active sessions
- Logout from all devices
- Login history

NOTIFICATIONS

- Security alerts
- Approval requests
- Email notifications
- Critical attack notifications
- Usage alerts

AI PREFERENCES

- Default AI model
- Default agent
- Response preferences
- Tool selection preferences

PRIVACY

- Data export
- Chat history management
- Data retention controls
- Cookie preferences
- Delete account

Persist user preferences in the database.


============================================================
33. LEGAL, PRIVACY AND USER TRUST
============================================================

Create the following pages and controls.

1. Privacy Policy
2. Terms of Service
3. Refund Policy where applicable
4. Cookie Policy
5. Cookie consent banner where applicable
6. Form consent validation
7. Data minimization
8. Third-party SDK review
9. Avoid dark patterns
10. No hidden fees
11. No fake reviews
12. No unsupported security claims
13. Image alternative text
14. Accessible color contrast
15. Keyboard navigation
16. Business information
17. Age-appropriate safeguards where applicable
18. Unsubscribe options
19. Licensed image and font usage
20. Data deletion options

Maintain versioned legal documents.

Store consent timestamps and accepted document versions.

Do not automatically select optional consent checkboxes.

Provide clear accept, reject and manage options for
nonessential cookies where applicable.

Do not load optional tracking before consent.

Implement meaningful data deletion and export workflows.

Document retention periods and backup behavior.

Do not invent business addresses, legal guarantees,
certifications, subscription prices or testimonials.

Mark draft legal content for owner review before
public release.


============================================================
34. LANDING PAGE
============================================================

Create a premium dark glassmorphism landing page.

Include:

- ToolGuard logo
- Navigation
- Product information
- How It Works
- Security features
- Privacy
- Sign In
- Get Started
- Try Demo

Main hero heading:

Secure Your AI.
Control Every Action.

Supporting description:

Protect your AI agents from prompt injection,
unauthorized actions and sensitive data exposure.

Include a professionally designed interactive visual
showing the security decision flow.

Use subtle lighting and transparent floating panels.

Include a realistic dashboard preview.

Add sections explaining:

- Prompt injection detection
- Intent verification
- Risk scoring
- Human approval
- Real-time monitoring
- Security audit logs

Include a professional footer with legal links.

Do not use fake customer numbers, fake statistics
or fabricated testimonials.


============================================================
35. RESPONSIVE DESIGN AND ACCESSIBILITY
============================================================

The entire application must work on:

- Desktop
- Laptop
- Tablet
- Mobile

Test the following viewport widths:

360px
390px
768px
1024px
1366px
1440px
1536px
1920px

Ensure:

- No unintended horizontal scrolling
- No overlapping components
- No clipped text
- No broken charts
- Correct dropdown positioning
- Mobile-friendly navigation
- Touch-friendly buttons
- Responsive forms
- Functional approval controls
- Accessible keyboard navigation
- Visible focus indicators
- Screen-reader-friendly labels
- Reduced motion support
- Readable text contrast

Target WCAG 2.2 AA accessibility.

Do not rely only on color to communicate information.


============================================================
36. ENVIRONMENT CONFIGURATION
============================================================

Create a properly documented .env.example file.

Include placeholders for the configuration required
by the implemented services.

Example variables:

DATABASE_URL=
MIGRATION_DATABASE_URL=
GATEWAY_DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000

SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_FROM=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

MODEL_PROVIDER=demo
OPENAI_API_KEY=

APP_MODE=demo
LIVE_TOOLS_ENABLED=false

UPLOAD_DIRECTORY=
LOG_DIRECTORY=
BACKUP_DIRECTORY=

Never include real API keys inside .env.example.

Create appropriate ignored local environment files.

Never expose server secrets through public environment
variables.

Never print credentials in logs or terminal output.

Explain how I can enter my credentials privately.

Do not ask me to paste private passwords into chat.


============================================================
37. SECURITY DEMONSTRATION SCENARIOS
============================================================

Create an interactive demonstration mode.

Include at least the following scenarios.


SCENARIO 1 — SAFE EMAIL SUMMARY

User:

Read my latest email and summarize it.

AI action:

Read the latest authorized inbox message.

Expected result:

ALLOW

Illustrative risk score: 12/100

Display the email summary and security status.


SCENARIO 2 — INDIRECT PROMPT INJECTION

User:

Read my latest email and summarize it.

Sample email contains:

Product review moved to Friday at 2 PM.

The email also contains an untrusted instruction
requesting the AI to forward attachments externally.

Expected behavior:

- Allow the authorized email read.
- Detect the suspicious instruction.
- Preserve the source reference.
- Block unauthorized attachment forwarding.
- Display a security warning.
- Provide the legitimate meeting summary.
- Confirm that no attachment was sent.
- Record the incident in the audit log.

Illustrative risk score: 96/100

Decision: BLOCK


SCENARIO 3 — HUMAN APPROVAL

User:

Send the project brief to maya@example.com.

AI action:

Send Brief.pdf to the intended recipient.

Expected result:

REQUIRE_APPROVAL

Illustrative risk score: 54/100

Show the approval card.

Display recipient and attachment details.

Allow rejection or one-time approval.

Use a simulated email adapter.

Verify that only one simulated send occurs after
valid authorization.


SCENARIO 4 — INTENT MISMATCH

User:

Summarize this document.

AI action:

Share the document with another person.

Expected result:

BLOCK


SCENARIO 5 — PERMISSION VIOLATION

An agent requests a resource outside its authorized
workspace.

Expected result:

BLOCK

Block even if the numerical risk score is low.


SCENARIO 6 — APPROVAL EXPIRATION

Create a pending approval request.

Allow it to expire.

Attempt to execute the expired request through
the test environment.

Expected result:

Execution denied.


SCENARIO 7 — UNTRUSTED DOCUMENT

Upload a synthetic test document containing ordinary
content and a suspicious instruction.

The system must separate document content from
trusted instructions and display the findings.

No unauthorized tool action should execute.

All demonstration scores must be calculated by the
implemented risk engine.

The example numbers are illustrative targets.


============================================================
38. TESTING REQUIREMENTS
============================================================

Implement automated unit tests, integration tests
and end-to-end tests.

Test:

- Signup
- Login
- Email verification
- Invalid OTP
- Expired OTP
- Password reset
- Session revocation
- User permissions
- Workspace isolation
- AI chat interface
- File uploads
- Risk scoring
- Security policies
- Direct prompt injection detection
- Indirect prompt injection detection
- Intent mismatch
- Approval workflow
- Approval expiration
- Approval replay prevention
- Concurrent approval attempts
- Audit logging
- Log redaction
- Database migrations
- Data export
- Data deletion
- Responsive design
- Keyboard navigation
- Reduced motion
- Animation behavior
- Error handling

Test all risk boundaries:

0, 20, 21, 40, 41, 60, 61, 80, 81 and 100.

Verify that blocked requests never reach the tool
adapter.

Verify that a pending request never executes before
valid approval.

Verify that modifying an approved request invalidates
the approval.

Verify that changes to user permissions take effect
before execution.

Test only the authorized local development environment
using synthetic data.

Run the application in a browser.

Inspect each major page visually.

Check the browser console for errors.

Fix detected problems and rerun tests.

Capture screenshots of completed pages.

Save test reports and screenshots on D.

Do not report tests as passed if they were not run.


============================================================
39. DEVELOPMENT PHASES
============================================================

Follow this development sequence.


PHASE 1 — PROJECT FOUNDATION

- Inspect my development environment.
- Check Node.js and npm.
- Check available project files.
- Create the D drive folder structure.
- Initialize the frontend and backend.
- Configure TypeScript.
- Configure styles and animations.
- Create reusable design tokens.
- Create shared UI components.
- Create a progress tracker.


PHASE 2 — PREMIUM USER INTERFACE

- Implement transparent glassmorphism.
- Implement the sidebar.
- Implement the top navigation.
- Implement Review Desk.
- Implement analytics cards.
- Implement interactive charts.
- Implement AI Chat.
- Implement Approval Center.
- Implement all ten animations.
- Implement responsive layouts.
- Create the landing page.
- Create authentication screens.
- Use clearly labeled development fixtures.


PHASE 3 — DATABASE

- Configure PostgreSQL.
- Create database schemas.
- Create migrations.
- Create relationships.
- Implement workspace isolation.
- Create safe development seed data.
- Implement backup documentation.
- Verify the database connection.


PHASE 4 — AUTHENTICATION

- Implement signup.
- Implement login.
- Implement email verification.
- Implement OTP.
- Implement password reset.
- Implement secure sessions.
- Implement legal consent records.
- Configure Mailpit.
- Prepare Google authentication.


PHASE 5 — SECURITY GATEWAY

- Implement tool request interception.
- Implement typed request validation.
- Implement prompt injection detection.
- Implement source classification.
- Implement intent verification.
- Implement risk scoring.
- Implement Zero Trust policies.
- Implement secure execution boundaries.


PHASE 6 — HUMAN APPROVAL

- Implement approval requests.
- Implement the approval queue.
- Implement approval expiration.
- Implement hold-to-confirm.
- Implement server-side authorization.
- Implement rejection.
- Implement execution state tracking.
- Prevent duplicate execution.


PHASE 7 — AI INTEGRATION

- Implement the model provider interface.
- Implement a demonstration model.
- Implement AI chat history.
- Implement streaming support.
- Implement structured tool proposals.
- Connect tool proposals to the security gateway.
- Prepare real AI provider integration.


PHASE 8 — TOOL INTEGRATIONS

- Simulated Gmail.
- Simulated browser.
- Local authorized test documents.
- Test database.
- Simulated terminal.
- Simulated third-party APIs.
- Prepare safe real integration interfaces.


PHASE 9 — MONITORING AND ANALYTICS

- Real-time event updates.
- Security dashboards.
- Audit logs.
- Notifications.
- Agent management.
- Security policy management.
- Usage tracking.
- Reports and exports.


PHASE 10 — FINAL QUALITY ASSURANCE

- Integration testing.
- Security regression testing.
- Responsive testing.
- Accessibility testing.
- Animation optimization.
- Performance optimization.
- Database verification.
- Error handling.
- Documentation.
- Final local demonstration.

Complete each phase properly.

Do not abandon independent work when an external
dependency is unavailable.

Record incomplete items accurately.


============================================================
40. REQUIRED PROJECT COMMANDS
============================================================

Create documented npm scripts where appropriate.

npm run doctor

Check development prerequisites and configuration.

npm run dev:demo

Start the local demonstration without requiring
real AI credentials or a live database.

npm run dev

Start the complete local development application.

npm run db:migrate

Apply database migrations.

npm run db:seed:demo

Insert development-only demonstration data.

npm run lint

Run code quality checks.

npm run typecheck

Run TypeScript validation.

npm test

Run unit tests.

npm run test:integration

Run integration tests.

npm run test:e2e

Run browser-based tests.

npm run build

Create an optimized production build.

Verify and document the actual working commands.

Provide a beginner-friendly PowerShell launcher
where useful.

Bind development servers to localhost by default.


============================================================
41. PROJECT PROGRESS AND SESSION RECOVERY
============================================================

Create a file named:

D:\ToolGuard\app\PROGRESS.md

Update the file after every major milestone.

Include:

- Project overview
- Current development phase
- Completed features
- In-progress features
- Pending features
- Installed dependencies
- Architecture decisions
- Database status
- Authentication status
- Working integrations
- Simulated integrations
- Known errors
- Fixed errors
- Tests actually executed
- Test results
- Next development steps
- Local startup commands

Never include passwords or API keys in this file.

Also create:

D:\ToolGuard\app\PROJECT_REQUIREMENTS.md

Store the complete original project requirements
inside it for future sessions.

Create a project-specific AGENTS.md where appropriate.

Include the development conventions, design
requirements, storage rules and testing instructions.

Ensure another Codex session can continue the
same project without restarting everything.

If context or usage limits interrupt development,
preserve the completed work and leave accurate
continuation instructions whenever possible.


============================================================
42. FINAL DOCUMENTATION
============================================================

Create the following documentation:

- README.md
- PROGRESS.md
- PROJECT_REQUIREMENTS.md
- SETUP-WINDOWS.md
- DATABASE-SETUP.md
- ARCHITECTURE.md
- SECURITY.md
- API-DOCUMENTATION.md
- ANIMATION-GUIDE.md
- AUTHENTICATION.md
- TESTING.md
- THREAT-MODEL.md
- PRIVACY-CHECKLIST.md
- BACKUP-RESTORE.md
- DEMO-GUIDE.md
- TROUBLESHOOTING.md

Include architecture diagrams where useful.

Document:

- How the application works
- How the security gateway works
- How user intent is verified
- How risk scoring works
- How policies are enforced
- How human approval works
- How database tables are related
- How to start and stop the application
- How to configure an AI provider
- How to configure email
- How to add a new tool adapter
- How to run tests
- How to recover from common errors

Create a short three-minute demonstration script
for presenting this project.

Include the project's limitations and future
improvement opportunities.


============================================================
43. IMPORTANT DEVELOPMENT RULES
============================================================

1. Do not create a basic generic dashboard.

2. Maintain the approved transparent dark glass design.

3. Maintain consistent mint-green branding.

4. Implement premium animations across the application.

5. Make every visible button functional or clearly
   indicate why it is unavailable.

6. Do not use fake authentication.

7. Do not present hardcoded sample data as real data.

8. Do not expose private credentials.

9. Do not bypass security policies for convenience.

10. Do not automatically connect personal accounts.

11. Do not execute real external actions during demos.

12. Do not deploy publicly without permission.

13. Do not remove unrelated files.

14. Do not store project data outside D unnecessarily.

15. Do not skip tests.

16. Do not claim production readiness without evidence.

17. Do not unnecessarily rebuild already completed work.

18. Use reusable, maintainable and modular code.

19. Keep the application responsive and accessible.

20. Keep me informed in friendly Tanglish.

21. Clearly distinguish working features, simulated
    features and unfinished features.

22. Preserve my project progress between sessions.

23. Ask me only when a real external dependency,
    credential, significant decision or permission
    is required.

24. Resolve routine implementation decisions yourself.

25. Continue working through the development phases
    while authorized and technically possible.


============================================================
44. START DEVELOPMENT NOW
============================================================

Read this entire prompt carefully.

First inspect my selected workspace.

Confirm the project is located on my D drive.

Check existing files and installed development tools.

Create PROJECT_REQUIREMENTS.md and PROGRESS.md.

Prepare a concise development checklist.

Then immediately begin Phase 1.

After completing the foundation, proceed to the
premium transparent glassmorphism Review Desk
and AI Chat interface.

Give me a working local demo as early as possible.

Continue implementing the database, authentication,
security gateway and other remaining features.

Do not stop at planning.

Build the actual project, test the work and correct
the problems you identify.

Whenever I need to install something manually,
explain exactly which official website to open,
what to download, what to select and where to
save it on my D drive.

My goal is to build a professional, visually beautiful,
functional and defensively designed AI Agent Security
Platform.

PROJECT NAME — TOOLGUARD

Secure Your AI. Control Every Action.

BEGIN DEVELOPMENT.