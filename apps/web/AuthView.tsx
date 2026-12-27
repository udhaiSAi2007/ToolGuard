'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MotionConfig } from 'motion/react'
import {
  ArrowLeft,
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  Database,
  Eye,
  EyeOff,
  FileText,
  Globe,
  LockKeyhole,
  Mail,
  SquareTerminal,
  Webhook,
} from 'lucide-react'
import { Brand, Submit, Tabs } from './Ui'
import { hosted } from './mode'
import { account } from './Settings'
import './auth.css'

const copy = {
  login: ['Welcome back', 'Sign in to your ToolGuard workspace.', 'Sign in'],
  signup: ['Create your account', 'Use your email to set up a private workspace.', 'Create account'],
  verify: ['Verify your email', 'Enter the six-digit code sent to', 'Verify email'],
  request: ['Verify your email', 'Request a new code for an unverified account.', 'Send verification code'],
  forgot: ['Forgot your password?', 'Enter your account email to request a reset code.', 'Send reset code'],
  reset: ['Set a new password', 'If an account exists, a reset code was sent to', 'Reset password'],
  totp: [
    'Two-step verification',
    'Enter the six-digit code from your authenticator app.',
    'Verify and sign in',
  ],
  backup: ['Use a backup code', 'Enter one unused backup code from your setup.', 'Verify and sign in'],
}
type Step = keyof typeof copy
type Config = { enabled: boolean; google: boolean; mailpit: boolean }
type Destination = 'login' | 'signup'

function Artwork() {
  const symbols = [Mail, Globe, Database, SquareTerminal, FileText, Webhook]
  return (
    <section className="auth-intro" aria-label="ToolGuard">
      <div className="auth-orbits" aria-hidden>
        <svg viewBox="0 0 460 220" fill="none">
          <defs>
            <linearGradient id="tg-wire" x1="0" x2="1">
              <stop stopColor="#5ff9b6" stopOpacity="0" />
              <stop offset=".4" stopColor="#5ff9b6" />
              <stop offset=".65" stopColor="#68facc" />
              <stop offset="1" stopColor="#79ffc6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="tg-shield" x2=".6" y2="1">
              <stop stopColor="#7affc0" />
              <stop offset="1" stopColor="#2d9266" />
            </linearGradient>
            <radialGradient id="tg-glass">
              <stop stopColor="#205642" />
              <stop offset="1" stopColor="#162f29" />
            </radialGradient>
          </defs>
          {Array.from({ length: 20 }, (_, i) => (
            <path
              key={i}
              d={
                'M-20 ' +
                (96 + i * 5) +
                ' C 128 ' +
                (230 - i * 11) +
                ' 122 ' +
                (35 + i * 7) +
                ' 228 109 S 360 ' +
                (211 - i * 11) +
                ' 480 ' +
                (20 + i * 5)
              }
              stroke="url(#tg-wire)"
              opacity={0.14 + i * 0.012}
              strokeWidth=".8"
            />
          ))}
          {[68, 82, 99].map((r, i) => (
            <circle
              key={r}
              cx="230"
              cy="109"
              r={r}
              stroke="#97ffce"
              strokeOpacity={0.32 - i * 0.09}
              strokeDasharray={i === 2 ? '2 6' : undefined}
            />
          ))}
          <circle cx="230" cy="109" r="67" fill="url(#tg-glass)" />
          <path
            d="M230 64 268 79V105Q266 134 230 154Q194 134 192 105V79Z"
            stroke="#8fffd3"
            strokeWidth="1.6"
            fill="url(#tg-shield)"
          />
          <path fill="#113326" d="M205 88 230 78l25 10v11l-19-7v40l-6 6-6-6V92l-19 7z" />
        </svg>
        {symbols.map((Icon, i) => (
          <span key={i}>
            <Icon size={18} />
          </span>
        ))}
      </div>
      <div className="auth-title">
        Secure Your AI.
        <br />
        <em>Control Every Action.</em>
      </div>
      <p>Review tool requests, inspect security findings and decide which actions your agents can take.</p>
    </section>
  )
}

function Password({ confirm = false, current = false }: { confirm?: boolean; current?: boolean }) {
  const [visible, toggle] = useState(false)
  const [strength, setStrength] = useState(0)
  const name = confirm ? 'confirm' : 'password'
  const label = confirm ? 'Confirm password' : current ? 'Password' : 'New password'
  const meter = !current && !confirm
  function estimate(s: string) {
    const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((pattern) => pattern.test(s)).length
    setStrength(!s ? 0 : s.length < 12 ? 1 : Math.min(4, 2 + Number(variety >= 3) + Number(s.length >= 16)))
  }
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="auth-input">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          required
          minLength={current ? 1 : 12}
          maxLength={128}
          autoComplete={current ? 'current-password' : 'new-password'}
          aria-describedby={meter ? 'password-tip' : undefined}
          onChange={meter ? (e) => estimate(e.currentTarget.value) : undefined}
        />
        <button
          type="button"
          className="icon"
          aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {meter && (
        <div className="between auth-strength" id="password-tip">
          <small>
            {
              [
                '12–128 characters',
                'Use at least 12 characters',
                'Fair length',
                'Good length and variety',
                'Long and varied',
              ][strength]
            }
          </small>
          <span className="row" aria-hidden>
            {[1, 2, 3, 4].map((n) => (
              <i key={n} className={n <= strength ? 'filled' : ''} />
            ))}
          </span>
        </div>
      )}
    </div>
  )
}

function Digits({ error }: { error: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const [values, change] = useState(['', '', '', '', '', ''])
  function focus(i: number) {
    refs.current[Math.max(0, Math.min(5, i))]?.focus()
  }
  function insert(index: number, raw: string) {
    const numbers = raw.replace(/\D/g, '').slice(0, 6)
    const start = numbers.length === 6 ? 0 : index
    const result = [...values]
    if (!numbers) result[start] = ''
    else
      Array.from(numbers).forEach((digit, i) => {
        if (start + i < 6) result[start + i] = digit
      })
    change(result)
    focus(start + numbers.length)
  }
  useEffect(() => {
    refs.current[0]?.focus()
  }, [])
  return (
    <fieldset className="auth-digits" aria-invalid={error}>
      <legend>Verification code</legend>
      {values.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          name={'digit' + i}
          inputMode="numeric"
          pattern="[0-9]"
          type="text"
          maxLength={6}
          required
          value={digit}
          aria-label={'Digit ' + (i + 1) + ' of 6'}
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => insert(i, e.currentTarget.value.slice(-6))}
          onPaste={(e) => {
            e.preventDefault()
            insert(i, e.clipboardData.getData('text'))
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digit && i > 0) {
              e.preventDefault()
              insert(i - 1, '')
            }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              focus(i + (e.key === 'ArrowLeft' ? -1 : 1))
            }
          }}
        />
      ))}
    </fieldset>
  )
}

export default function AuthView({ initial }: { initial: Destination }) {
  return hosted ? <GitHubLogin /> : <LocalLogin initial={initial} />
}
function GitHubLogin() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (new URLSearchParams(location.search).has('error'))
      setError('Sign-in failed. Check your verified GitHub email and try again.')
    void account('get-session')
      .then((user) => {
        if (user?.id) location.replace('/desk')
      })
      .catch(() => {})
  }, [])
  return (
    <main className="auth-page">
      <header className="between">
        <Brand />
        <a href="/demo" className="auth-demo row">
          Try Demo <ArrowUpRight size={16} />
        </a>
      </header>
      <div className="auth-layout">
        <Artwork />
        <section className="panel auth-panel stack" aria-label="Account access">
          <h1>Sign in to ToolGuard</h1>
          <p>
            Use GitHub to open your private workspace. Your first sign-in creates your account using your
            profile and verified email.
          </p>
          <p>
            AI chat sends your messages and recent chat context to Vercel AI Gateway and its model provider.
            File inspection stays in ToolGuard. Use sample data only.
          </p>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault()
              setBusy(true)
              setError('')
              try {
                const data = await account('sign-in/social', {
                  provider: 'github',
                  requestSignUp: true,
                  termsAccepted: true,
                  privacyAccepted: true,
                })
                location.assign(data.url)
              } catch (err) {
                setError((err as Error).message)
                setBusy(false)
              }
            }}
          >
            <label>
              <input required type="checkbox" /> I agree to the{' '}
              <a href="/terms" target="_blank" rel="noreferrer">
                terms
              </a>{' '}
              and{' '}
              <a href="/privacy" target="_blank" rel="noreferrer">
                privacy policy
              </a>
              .
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="btn primary" disabled={busy}>
              {busy ? 'Connecting…' : 'Continue with GitHub'}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
function LocalLogin({ initial }: { initial: Destination }) {
  const [step, setStep] = useState<Step>(initial)
  const [config, setConfig] = useState<Config | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [email, setEmail] = useState('')
  const [remaining, setRemaining] = useState(0)
  const [retry, setRetry] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const lock = useRef(false)
  const [title, intro, submitLabel] = copy[step]
  const direct = step === 'login' || step === 'signup'
  const signup = step === 'signup'
  const reset = step === 'reset'
  const emailOtp = step === 'verify' || reset
  const disabled = !config?.enabled || status === 'saving' || status === 'success'
  const [accepted, accept] = useState(false),
    [acknowledged, acknowledge] = useState(false)

  useEffect(() => {
    let mounted = true
    account('config')
      .then((c) => {
        if (mounted) setConfig(c)
      })
      .catch(() => {
        if (mounted) setError('Could not check the local account service.')
      })
    return () => {
      mounted = false
    }
  }, [retry])

  useEffect(() => {
    if (remaining <= 0) return
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000)
    return () => clearTimeout(timer)
  }, [remaining])

  function transition(next: Step, success = '') {
    setStep(next)
    setMessage(success)
    setStatus('')
    setError('')
    accept(false)
    acknowledge(false)
    setAttempt(0)
  }
  function navigate(next: Step) {
    if (lock.current) return
    transition(next)
  }

  async function execute(action: () => Promise<void>) {
    if (lock.current || disabled) return
    lock.current = true
    setError('')
    setMessage('')
    setStatus('saving')
    try {
      await action()
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : 'Could not reach the account service. Please try again.')
      setAttempt((n) => n + 1)
    } finally {
      lock.current = false
    }
  }

  async function requestCode(kind: 'reset' | 'verify') {
    const forgot = kind === 'reset'
    await account(
      forgot ? 'email-otp/request-password-reset' : 'email-otp/send-verification-otp',
      forgot ? { email } : { email, type: 'email-verification' },
    )
    setRemaining(60)
    transition(kind, step === kind ? 'If the address is eligible, a new code will arrive shortly.' : '')
  }

  function checkConsent() {
    if (signup && (!accepted || !acknowledged))
      throw Error('Review the Terms of Service and Privacy Policy before creating an account.')
  }
  async function google() {
    checkConsent()
    const result = await account('sign-in/social', {
      provider: 'google',
      requestSignUp: signup,
      termsAccepted: accepted,
      privacyAccepted: acknowledged,
    })
    const destination = new URL(result.url)
    if (destination.origin !== 'https://accounts.google.com') throw Error('Unexpected sign-in destination.')
    location.assign(destination.href)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await execute(async () => {
      const password = String(form.get('password') ?? '')
      const otp = Array.from({ length: 6 }, (_, i) => form.get('digit' + i)).join('')
      if ((signup || reset) && password !== form.get('confirm')) throw Error('Passwords must match.')
      if (step === 'request' || step === 'forgot') return requestCode(step === 'forgot' ? 'reset' : 'verify')
      if (signup) {
        checkConsent()
        await account('sign-up/email', {
          email,
          name: form.get('name'),
          password,
          termsAccepted: accepted,
          privacyAccepted: acknowledged,
        })
        setRemaining(60)
        transition('verify')
        return
      }
      if (emailOtp) {
        await account(
          reset ? 'email-otp/reset-password' : 'email-otp/verify-email',
          reset ? { email, otp, password } : { email, otp },
        )
        transition(
          'login',
          reset
            ? 'Password updated. Sign in with your new password.'
            : 'Email verified. Sign in to continue.',
        )
        return
      }
      const result =
        step === 'login'
          ? await account('sign-in/email', { email, password, rememberMe: form.has('remember') })
          : await account('two-factor/verify-' + (step === 'backup' ? 'backup-code' : 'totp'), {
              code: step === 'backup' ? form.get('recovery') : otp,
            })
      if (result.twoFactorRedirect) {
        transition('totp')
        return
      }
      setStatus('success')
      location.assign('/desk')
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="auth-page">
        <header className="between">
          <Brand />
          <a href="/demo" className="auth-demo row">
            Try Demo <ArrowUpRight size={16} />
          </a>
        </header>
        <div className="auth-layout">
          <Artwork />
          <section className="panel auth-panel stack" aria-label="Account access">
            {direct ? (
              <Tabs
                tabs={['Sign in', 'Sign up']}
                value={signup ? 'Sign up' : 'Sign in'}
                set={(next) => navigate(next === 'Sign in' ? 'login' : 'signup')}
              />
            ) : (
              <button
                className="auth-back row"
                disabled={status === 'saving'}
                onClick={() => navigate('login')}
              >
                <ArrowLeft size={16} /> Back to sign in
              </button>
            )}
            <div key={step} className="auth-content stack appear">
              <div>
                <h1>{title}</h1>
                <p>
                  {intro}
                  {emailOtp && (
                    <>
                      {' '}
                      <strong>{email}</strong>.
                    </>
                  )}
                </p>
              </div>
              {message && (
                <div className="auth-feedback" role="status">
                  <CircleCheck size={16} />
                  {message}
                </div>
              )}
              {config && !config.enabled && (
                <div className="auth-note">
                  <LockKeyhole size={16} />
                  <p>
                    Demo-only mode is active. Run <code>npm run dev</code> for account access or{' '}
                    <a href="/demo">open the demo</a>.
                  </p>
                </div>
              )}
              <form
                onSubmit={submit}
                className="auth-form stack"
                method="post"
                aria-busy={status === 'saving'}
              >
                {signup && (
                  <label className="auth-field">
                    Full name
                    <input name="name" required autoComplete="name" maxLength={80} pattern=".*\S.*" />
                  </label>
                )}
                {(direct || step === 'request' || step === 'forgot') && (
                  <label className="auth-field">
                    Email address
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value.trim())}
                      required
                      maxLength={254}
                    />
                  </label>
                )}
                {(emailOtp || step === 'totp') && <Digits key={attempt} error={!!error} />}
                {emailOtp && (
                  <small>
                    Codes expire in 5 minutes.
                    {config?.mailpit && (
                      <>
                        {' '}
                        <a href="http://127.0.0.1:8025" target="_blank" rel="noreferrer">
                          Open local Mailpit
                        </a>
                      </>
                    )}
                  </small>
                )}
                {step === 'backup' && (
                  <label className="auth-field">
                    Backup code
                    <input name="recovery" type="text" autoComplete="off" required maxLength={128} />
                  </label>
                )}
                {(direct || reset) && <Password current={step === 'login'} />}
                {(signup || reset) && <Password confirm />}
                {step === 'login' && (
                  <div className="between auth-options">
                    <label>
                      <input type="checkbox" name="remember" />
                      Remember me
                    </label>
                    <button type="button" onClick={() => navigate('forgot')}>
                      Forgot password?
                    </button>
                  </div>
                )}
                {signup && (
                  <div className="auth-consent stack">
                    <label>
                      <input
                        type="checkbox"
                        name="terms"
                        required
                        checked={accepted}
                        onChange={(e) => accept(e.target.checked)}
                      />
                      <span>
                        I agree to the{' '}
                        <a href="/terms" target="_blank" rel="noreferrer">
                          Terms of Service
                        </a>
                        .
                      </span>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="privacy"
                        required
                        checked={acknowledged}
                        onChange={(e) => acknowledge(e.target.checked)}
                      />
                      <span>
                        I acknowledge the{' '}
                        <a href="/privacy" target="_blank" rel="noreferrer">
                          Privacy Policy
                        </a>
                        .
                      </span>
                    </label>
                  </div>
                )}
                {error && (
                  <div className="auth-feedback auth-error" role="alert">
                    <CircleAlert size={16} />
                    {error}
                  </div>
                )}
                {!config && error ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setError('')
                      setRetry((n) => n + 1)
                    }}
                  >
                    Retry connection
                  </button>
                ) : config?.enabled ? (
                  <Submit status={status} label={submitLabel} />
                ) : (
                  <button className="btn primary" type="button" disabled>
                    {config ? 'Account service offline' : 'Checking local service…'}
                  </button>
                )}
                {direct && config?.google && (
                  <button type="button" className="btn" disabled={disabled} onClick={() => execute(google)}>
                    Continue with Google
                  </button>
                )}
              </form>
              {step === 'login' && (
                <button className="auth-action" onClick={() => navigate('request')}>
                  Verify an existing email
                </button>
              )}
              {step === 'signup' && (
                <button className="auth-action" onClick={() => navigate('login')}>
                  Already have an account? Sign in
                </button>
              )}
              {emailOtp && (
                <div className="between auth-options">
                  <button
                    disabled={disabled || remaining > 0}
                    onClick={() => execute(() => requestCode(reset ? 'reset' : 'verify'))}
                  >
                    {remaining ? 'Resend in ' + remaining + 's' : 'Resend code'}
                  </button>
                  <button onClick={() => navigate(reset ? 'forgot' : 'request')}>Change email</button>
                </div>
              )}
              {step === 'totp' && (
                <button className="auth-action" onClick={() => navigate('backup')}>
                  Use a backup code
                </button>
              )}
              {step === 'backup' && (
                <button className="auth-action" onClick={() => navigate('totp')}>
                  Use authenticator app
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    </MotionConfig>
  )
}
