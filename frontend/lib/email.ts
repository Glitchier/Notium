import nodemailer from "nodemailer"

// The email seam: the only file that knows HOW email is sent (Gmail SMTP, free, any recipient).
// Uses a Google *app password*: it can only send mail and is revocable on its own.
if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
  throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD are not set. Check .env")
}

const transport = nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
})

export async function sendEmail(to: string, subject: string, html: string) {
  await transport.sendMail({
    from: `Notium <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
  })
}

// Any user-controlled string put into email HTML must be escaped (guide 01, fix 5).
export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
