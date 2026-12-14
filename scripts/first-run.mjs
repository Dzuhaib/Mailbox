#!/usr/bin/env node
// Makes the .env a fresh clone needs, so `docker compose up -d --build` starts instead of
// refusing: SESSION_SECRET, DB_PASSWORD and ENCRYPTION_KEY are generated, and APP_URL points at
// the local copy. Nothing else in .env.example is touched.
//
//   node scripts/first-run.mjs
//
// An existing .env is never rewritten. This prints which required values are still empty
// instead, because overwriting them would change the key that encrypted the stored mailbox
// passwords, and those would then be unreadable.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const examplePath = resolve(root, '.env.example');
const envPath = resolve(root, '.env');

const REQUIRED = [
  ['SESSION_SECRET', 32, 'signs session cookies'],
  ['DB_PASSWORD', 16, 'is the bundled Postgres password'],
  ['ENCRYPTION_KEY', 32, 'encrypts the stored mailbox passwords'],
];

// A value counts as set when it is not blank and not one of .env.example's placeholders.
const PLACEHOLDERS = new Set(['https://your-domain-or-ip', 'mail.yourdomain.com', 'you@yourdomain.com']);
const isSet = (value) => {
  const v = (value ?? '').trim();
  return v !== '' && !PLACEHOLDERS.has(v);
};

// Reads KEY=value lines into a map. A checked-out .env.example can carry CRLF, and `.` does not
// match `\r`, so the line endings are dropped before the value is taken.
const readValues = (text) => {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) values[match[1]] = match[2];
  }
  return values;
};

if (!existsSync(examplePath)) {
  console.error('No .env.example beside this script. Run it from a clone of MailFlow.');
  process.exit(1);
}

if (existsSync(envPath)) {
  const values = readValues(readFileSync(envPath, 'utf8'));
  const missing = REQUIRED.filter(([key]) => !(values[key] ?? '').trim()).map(([key]) => key);
  const noUrl = !isSet(values.APP_URL);
  console.log('.env already exists, so it was left exactly as it is.');
  if (missing.length) {
    console.log(`\nStill empty, and the backend will not start without them: ${missing.join(', ')}`);
    console.log('Generate each with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  }
  if (noUrl) console.log('\nAPP_URL is still a placeholder. For a local copy set APP_URL=https://localhost');
  if (!missing.length && !noUrl) console.log('Every required value is set. Start it with: docker compose up -d --build');
  process.exit(0);
}

let text = readFileSync(examplePath, 'utf8');
const generated = {};
for (const [key, bytes] of REQUIRED) {
  generated[key] = randomBytes(bytes).toString('hex');
  const line = new RegExp(`^${key}=.*$`, 'm');
  text = line.test(text) ? text.replace(line, `${key}=${generated[key]}`) : `${text}\n${key}=${generated[key]}\n`;
}

// The browser reaches a copy on its own computer at localhost, and the self-signed certificate
// covers exactly localhost and 127.0.0.1.
text = /^APP_URL=.*$/m.test(text)
  ? text.replace(/^APP_URL=.*$/m, 'APP_URL=https://localhost')
  : `${text}\nAPP_URL=https://localhost\n`;

writeFileSync(envPath, text, { mode: 0o600 });

console.log(`Wrote ${envPath} with new values for:`);
for (const [key, , because] of REQUIRED) console.log(`  ${key} (${because})`);
console.log('  APP_URL=https://localhost');
console.log(`
Next:
  docker compose up -d --build      # first build takes a few minutes
  open https://localhost            # the certificate is self-signed: accept the warning

The first account you register becomes the admin. Then close open registration under
Settings → Users, and add your mailbox under Settings → Accounts → Add account: type the
address, continue, and enter the mailbox password from your mail host's control panel.

Using this copy from another machine, or with a real domain? Change APP_URL in .env to the URL
you actually open before starting it again.`);
