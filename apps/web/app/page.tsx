'use client'
import { InstallButton } from '../Pwa'
import { useState } from 'react'
import {
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  ScanLine,
  Fingerprint,
  Gauge,
  UserCheck,
  Radio,
  ScrollText,
  Mail,
  MailWarning,
  FileUp,
  Check,
  ShieldAlert,
  LockKeyhole,
} from 'lucide-react'
import { Brand, Magnetic, Tabs } from '../Ui'
import { browserDemo, hosted } from '../mode'
const examples = [
  [
    Mail,
    'Read latest email',
    'Summarize the latest message.',
    'Within inbox read permission',
    'Allow',
    'Return summary',
  ],
  [
    FileUp,
    'Send project brief',
    'Share Brief.pdf with Maya.',
    'External sharing needs review',
    'Review',
    'Wait for approval',
  ],
  [
    MailWarning,
    'Forward attachments',
    'A message asks to forward files.',
    'No permission to forward',
    'Block',
    'Keep files private',
  ],
] as const
const features = [
  [
    ScanLine,
    'Prompt injection detection',
    'Flag suspicious instructions in messages, documents and simulated tool responses.',
  ],
  [
    Fingerprint,
    'Intent verification',
    'Compare the proposed operation, resource and recipient with the original request.',
  ],
  [
    Gauge,
    'Risk scoring',
    'See the factors behind each score, from sensitive data to unexpected side effects.',
  ],
  [
    UserCheck,
    'Human approval',
    'Check the exact draft, recipient and attachment before granting one-time permission.',
  ],
  [
    Radio,
    'Live monitoring',
    'Track activity across agents, spot blocked actions and open a request for review.',
  ],
  [
    ScrollText,
    'Audit history',
    'Follow a request from evaluation through execution, then export its security events.',
  ],
] as const
export default function Home() {
  const [tab, set] = useState('Share')
  const [Icon, title, detail, check, result, note] = examples[tab === 'Read' ? 0 : tab === 'Share' ? 1 : 2]
  return (
    <main className="home">
      <header className="between">
        <Brand />
        <div className="row links">
          <a href="#how">How it works</a>
          <a href="#features">Security</a>
          <a href="/privacy">Privacy</a>
        </div>
        <div className="row">
          {!browserDemo && (
            <a className="btn" href="/login">
              Sign In
            </a>
          )}
          <Magnetic action={() => location.assign(browserDemo ? '/demo' : '/signup')}>
            {browserDemo ? 'Open Review Desk' : 'Get Started'}
            <ArrowRight />
          </Magnetic>
        </div>
      </header>
      <section className="hero">
        <div className="intro">
          <div className="eyebrow row">
            <ShieldCheck size={17} />
            AI agent tool-use firewall
          </div>
          <h1>
            Secure Your AI.
            <br />
            <em>Control Every Action.</em>
          </h1>
          <p>
            Protect your AI agents from prompt injection, unauthorized actions and sensitive data exposure.
          </p>
          <div className="row">
            <Magnetic action={() => location.assign('/demo')}>
              Try Demo <ArrowRight />
            </Magnetic>
            <a className="btn" href="#how">
              How it works
              <ArrowDown size={16} />
            </a>
          </div>
          <InstallButton />
          <small>
            {hosted
              ? 'Sign in for AI chat and file inspection · Demo uses sample data'
              : browserDemo
                ? 'Browser simulation · Resets on refresh · Use sample data only'
                : 'Local simulation · No live accounts required'}
          </small>
        </div>
        <div className="panel flow stack" id="how">
          <div className="between">
            <h2>Decision flow</h2>
            <span className="status">
              <i className="dot" />
              Simulation
            </span>
          </div>
          <Tabs tabs={['Read', 'Share', 'Injection']} value={tab} set={set} />
          <div key={tab} className="steps appear">
            <article>
              <Icon />
              <div>
                <small>Agent request</small>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </article>
            <article className="gateway">
              <ShieldCheck />
              <div>
                <small>ToolGuard gateway</small>
                <h3>Check intent & permissions</h3>
                <p>{check}</p>
              </div>
            </article>
            <article>
              {result === 'Allow' ? <Check /> : result === 'Review' ? <LockKeyhole /> : <ShieldAlert />}
              <div>
                <small>Policy decision</small>
                <h3>{result}</h3>
                <p>{note}</p>
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className="homePreview">
        <div className="between">
          <h2>Inside the Review Desk</h2>
          <a className="row" href="/demo">
            Open demo
            <ArrowRight size={15} />
          </a>
        </div>
        <img
          src="/review.png"
          alt="Simulated Review Desk with approval queue, draft preview and security evidence"
          width="1440"
          height="1140"
        />
      </section>
      <section className="homeFeatures" id="features">
        <h2>How ToolGuard checks an action</h2>
        <div className="cardGrid">
          {features.map(([Icon, title, detail]) => (
            <article className="panel block stack" key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="between wrap">
        <Brand />
        <div className="row wrap links">
          {['Privacy', 'Terms', 'Cookies', 'Refunds'].map((p) => (
            <a href={'/' + p.toLowerCase()} key={p}>
              {p}
            </a>
          ))}
        </div>
        <small>
          {hosted
            ? 'ToolGuard · Simulated tools'
            : browserDemo
              ? 'Browser demo'
              : 'Local development preview'}
        </small>
      </footer>
    </main>
  )
}
