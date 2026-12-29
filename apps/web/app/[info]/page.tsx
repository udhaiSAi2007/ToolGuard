import { notFound } from 'next/navigation'
import { Brand } from '../../Ui'
import { browserDemo, hosted } from '../../mode'
const info: Record<string, string[]> = {
  privacy: [
    'Privacy Policy',
    'The local development instance stores account details, session records, legal consent, conversations, settings and security activity on this computer. The workspace owner controls access. Use only synthetic test data.',
    'Demo history is held in memory. Signed-in workspace history is kept until deletion. Clearing chats preserves separate security evidence. Extracted upload text is stored privately with a one-hour validity window. File cleanup may wait for subsequent activity.',
    'Use Settings → Privacy to export data, clear chats or delete an account. Backups and local Mailpit messages require separate removal by the local operator. No automatic cloud backup is configured.',
    'The simulator uses local adapters. Google and external SMTP require separate setup. Review any configured provider before sending data. No tracking or advertising SDK is installed.',
  ],
  terms: [
    'Terms of Service',
    'Use this local development instance only for authorized testing with synthetic data. Do not submit private documents, credentials or live customer records.',
    'Demo actions affect only synthetic fixtures. Risk scores represent configured rules. Review the original request and evidence independently before relying on any decision.',
    'This preview does not provide security guarantees or production services. The owner must supply business identity, contact details, applicable age restrictions and jurisdiction before public release.',
  ],
  cookies: [
    'Cookie Policy',
    'The sandbox uses an HTTP-only cookie to keep its simulated workspace separate. It expires after eight hours. Account sign-in uses session cookies and may use temporary verification or OAuth cookies.',
    'No optional analytics, marketing or advertising cookies are enabled. End the demo or sign out to clear the active session. Browser controls can block cookies, which will prevent sign-in.',
  ],
  refunds: [
    'Refund Policy',
    'The local preview does not collect payments or sell subscriptions. Budget amounts represent simulated usage only. There is no charge to refund.',
    'Before any paid launch, the owner must publish pricing, billing details and the applicable refund and cancellation process.',
  ],
}
const demoInfo: Record<string, string[]> = {
  privacy: [
    'The demo keeps simulated requests, chats and preferences in this tab. Refresh to reset them. Use synthetic data only. Accounts, uploads and local models require the local app.',
  ],
  cookies: [
    'The browser demo does not use a ToolGuard session cookie. Its workspace lives in memory and resets on refresh.',
  ],
  terms: [
    'This simulation uses scripted replies and sample tools. It cannot authorize real actions or provide production protection. Use synthetic data only.',
  ],
  refunds: ['The demo is free. Budgets and usage are simulated. No payments are collected.'],
}
const hostedInfo: Record<string, string[]> = {
  privacy: [
    'GitHub provides your profile and verified email for sign-in. ToolGuard stores account details, sessions, consent, chats, preferences and security records in PostgreSQL. You can export your data or clear chats in Settings. Security records remain after chats are cleared.',
    'Vercel AI Gateway routes ordinary chat messages and up to three recent AI exchanges to GPT-5.4 nano through OpenAI or Microsoft Azure. Uploaded files and simulated tool results are excluded. Do not paste sensitive information into chat.',
    'ToolGuard extracts text for inspection. The temporary copy expires after one hour and is removed on subsequent upload activity or when you remove the attachment. File names and security findings can remain in workspace records.',
    ...demoInfo.cookies,
  ],
  terms: [
    'Use sample data for authorized testing only. AI can make mistakes. Tool actions are simulations and cannot change external accounts. Check important decisions independently.',
  ],
  cookies: [
    'Sign-in requires essential session and GitHub OAuth cookies. Sign out to end your session. No advertising cookies are used.',
  ],
  refunds: demoInfo.refunds,
}
export default async function Page({ params }: { params: Promise<{ info: string }> }) {
  const key = (await params).info
  if (!Object.hasOwn(info, key)) notFound()
  const [name, ...copy] = info[key]
  return (
    <main className="legal stack">
      <Brand />
      <section className="panel block stack">
        <small>{hosted ? 'Version 1.0' : 'Version 1.0 · Draft for owner review before release'}</small>
        <h1>{name}</h1>
        {(hosted ? hostedInfo[key] : browserDemo ? demoInfo[key] : copy).map((p) => (
          <p key={p}>{p}</p>
        ))}
        <a href="/">Return to ToolGuard</a>
      </section>
    </main>
  )
}
