// Creates a staff account or resets its password from the command line, e.g. if everyone is locked out.
//   npm run admin:create -- --email you@example.com --name "Your Name" [--role owner|editor]
// The password is read from the ADMIN_PASSWORD environment variable, or a strong one is generated and printed.
import './env.ts';
import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { hashPassword, passwordProblem } from './auth.ts';
import { db, now } from './db.ts';

const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' }, role: { type: 'string', default: 'owner' } } });
const email = values.email?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--role owner|editor]');
  process.exit(1);
}
const password = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString('base64url');
const problem = passwordProblem(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}
const role = values.role === 'editor' ? 'editor' : 'owner';
const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
if (existing) {
  db.prepare('UPDATE admins SET password_hash = ? WHERE email = ?').run(hashPassword(password), email);
  console.log(`Password reset for ${email}.`);
} else {
  db.prepare('INSERT INTO admins (email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(email, values.name ?? email.split('@')[0], role, hashPassword(password), now());
  console.log(`Created ${role} account for ${email}.`);
}
if (!process.env.ADMIN_PASSWORD) console.log(`Temporary password: ${password}\nSign in at /admin and change it under Your account.`);
