import nodemailer from 'nodemailer'
import type { Category } from './db'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function buildTransport() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: requireEnv('GMAIL_USER'),
      pass: requireEnv('GMAIL_APP_PASSWORD'),
    },
  })
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function buildDigestHtml(categoriesWithPending: Array<Category & { pendingTitles: string[] }>): string {
  const sections = categoriesWithPending
    .map(
      (c) => `
      <h2 style="font-size:16px;margin:20px 0 8px;">${escapeHtml(c.name)}</h2>
      <ul style="margin:0 0 12px;padding-left:20px;">
        ${c.pendingTitles.map((title) => `<li style="margin-bottom:4px;">${escapeHtml(title)}</li>`).join('\n')}
      </ul>`,
    )
    .join('\n')

  return `
    <div style="font-family:system-ui,sans-serif;color:#111;max-width:480px;">
      <h1 style="font-size:20px;margin:0 0 4px;">Your pending items this week</h1>
      <p style="color:#555;font-size:13px;margin:0 0 16px;">Butler weekly digest</p>
      ${sections}
    </div>
  `
}

export async function sendWeeklyDigest(categoriesWithPending: Array<Category & { pendingTitles: string[] }>) {
  const transport = buildTransport()
  const to = process.env.RECIPIENT_EMAIL || process.env.GMAIL_USER
  const from = process.env.GMAIL_USER

  await transport.sendMail({
    from,
    to,
    subject: 'Butler: your pending items this week',
    html: buildDigestHtml(categoriesWithPending),
  })
}
