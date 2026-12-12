// Outgoing email (password resets, order receipts). Uses SMTP when SMTP_HOST is set; otherwise the email is
// printed in the server log so everything still works on a laptop without a mail account.
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env.ts';

let transport: Transporter | undefined;
const getTransport = () =>
  (transport ??= nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.secure,
    auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
  }));

export const mailConfigured = () => !!env.mail.host;

export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured()) {
    console.log(`\n[mail] SMTP is not set up, so this email was not sent. It would have gone to ${to}:\n  Subject: ${subject}\n  ${text.replace(/\n/g, '\n  ')}\n`);
    return;
  }
  try {
    await getTransport().sendMail({ from: env.mail.from, to, subject, text });
  } catch (e) {
    // Never let a mail outage break the request that triggered it (sign-up, order, reset).
    console.error(`[mail] could not send "${subject}" to ${to}:`, (e as Error).message);
  }
}
