// Loads the .env file in the project folder (if there is one) and gathers every server setting in one place.
// Import this first: other server modules read process.env when they load. See .env.example for what each one does.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const envFile = resolve(import.meta.dirname, '../.env');
// Values already set in the real environment (e.g. by the host's dashboard) win over the file.
if (existsSync(envFile)) process.loadEnvFile(envFile);

// Placeholders copied from .env.example count as "not set".
const PLACEHOLDER = /replace_me|your-domain|your-mail-provider/i;
const str = (k: string) => {
  const v = process.env[k]?.trim();
  return v && !PLACEHOLDER.test(v) ? v : undefined;
};

export const env = {
  production: process.env.NODE_ENV === 'production',
  port: Number(str('PORT') ?? 8787),
  /** Public address of the site, used in password-reset emails and as the Paystack return address. */
  siteUrl: str('PUBLIC_SITE_URL')?.replace(/\/$/, ''),
  paystack: {
    secretKey: str('PAYSTACK_SECRET_KEY'),
    publicKey: str('PAYSTACK_PUBLIC_KEY'),
    /** Only changed for local testing against scripts/paystack-mock.mjs. */
    baseUrl: (str('PAYSTACK_BASE_URL') ?? 'https://api.paystack.co').replace(/\/$/, ''),
  },
  mail: {
    host: str('SMTP_HOST'),
    port: Number(str('SMTP_PORT') ?? 587),
    secure: str('SMTP_SECURE') === 'true',
    user: str('SMTP_USER'),
    pass: str('SMTP_PASS'),
    from: str('MAIL_FROM') ?? 'Goldenshak Farms <no-reply@localhost>',
  },
};

/** True when a real (or test) Paystack secret key has been filled in, not the placeholder. */
export const paystackEnabled = () => {
  const k = env.paystack.secretKey;
  return !!k && /^sk_(test|live)_/.test(k);
};
