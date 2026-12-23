import nodemailer from 'nodemailer'
import { z } from 'zod'
import { delivery } from './account-providers'

const templates = {
  welcome: [
    'Welcome to ToolGuard',
    'Your email is verified. Sign in to open your personal workspace and review the available simulated tools.',
  ],
  verify: ['Verify your email', 'Use this code to verify your ToolGuard email address.'],
  reset: ['Reset your password', 'Use this code to choose a new ToolGuard password.'],
  security: [
    'Account security alert',
    'Your account security settings changed. If you did not request this, reset your password and revoke all sessions.',
  ],
  login: [
    'New login',
    'A new session started. If this was not you, reset your password and sign out of all devices.',
  ],
  suspicious: [
    'Unusual login',
    'A new browser signed in. Review your sessions and change your password if this was not you.',
  ],
  blocked: [
    'Security event',
    'A simulated tool action was blocked. Review Security Events. You can turn off these messages in Settings.',
  ],
  approval: [
    'Approval requested',
    'A simulated operation is awaiting your decision. Review the exact details in the Approval Queue. You can turn off these messages in Settings.',
  ],
  deleted: [
    'Account deleted',
    'Your account and local workspace have been deleted. Previously created backups may retain older records.',
  ],
}
export type MailKind = keyof typeof templates

export async function sendMail(email: string, kind: MailKind, otp?: string) {
  if (!z.email().max(254).safeParse(email).success) throw Error('Invalid recipient')
  const { from, transport } = delivery(process.env)
  if (otp && !/^\d{6}$/.test(otp)) throw Error('Invalid mail payload')
  const [subject, copy] = templates[kind]
  const code = otp
    ? '\n\n' +
      otp +
      '\n\nExpires in 5 minutes. Do not share this code. If you did not request it, ignore this message.'
    : ''
  const sender = nodemailer.createTransport(transport)
  await sender.sendMail({
    from,
    to: { name: '', address: email },
    subject: 'ToolGuard • ' + subject,
    text: copy + code + '\n\nToolGuard • ' + new Date().toISOString(),
  })
}
export async function notice(email: string, kind: MailKind) {
  await sendMail(email, kind).catch(() =>
    console.warn(JSON.stringify({ event: 'notification_failed', kind })),
  )
}
