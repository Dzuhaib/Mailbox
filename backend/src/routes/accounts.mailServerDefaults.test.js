// Adding an account with only its address and password: the servers a hosting panel gives that
// domain are filled in, and anything the request states itself is left alone.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/db.js', () => ({ query: vi.fn() }));
vi.mock('../middleware/auth.js', () => ({
  requireAuth: (req, _res, next) => { req.session = { userId: 'user-1' }; next(); },
}));
vi.mock('../index.js', () => ({ imapManager: { connectAccount: vi.fn().mockResolvedValue(undefined) } }));
vi.mock('../services/connectionPolicy.js', () => ({
  getConnectionPolicy: vi.fn().mockResolvedValue({ allowPrivateHosts: false, allowInsecureTls: false, allowNonstandardPorts: false }),
}));
// No DNS in a unit test: every host is accepted, and the calls are recorded.
vi.mock('../services/hostValidation.js', () => ({
  validateHost: vi.fn().mockResolvedValue(null),
  validatePort: vi.fn().mockReturnValue(null),
}));

import express from 'express';
import accountRoutes from './accounts.js';
import { query } from '../services/db.js';
import { validateHost } from '../services/hostValidation.js';

const ID = '44444444-4444-4444-4444-444444444444';

// The INSERT's parameter list, once the row it returns has been faked.
const insertParams = async (body) => {
  query.mockResolvedValueOnce({ rows: [{ id: ID, ...body }] });
  const response = await fetch(base, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  expect(response.status).toBe(200);
  const [sql, params] = query.mock.calls[0];
  expect(sql).toContain('INSERT INTO email_accounts');
  return { params, keys: sql.slice(sql.indexOf('('), sql.indexOf(')')).replace(/[()\s]/g, '').split(','), body };
};

const rowOf = ({ params, keys }) => Object.fromEntries(keys.map((key, i) => [key, params[i]]));

let server, base;
beforeAll(async () => {
  // Storing the password encrypts it, and that refuses to run without a key.
  process.env.ENCRYPTION_KEY = 'a'.repeat(64);
  const app = express();
  app.use(express.json());
  app.use('/api/accounts', accountRoutes);
  await new Promise(resolve => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}/api/accounts`;
});
afterAll(async () => { await new Promise(resolve => server.close(resolve)); });
beforeEach(() => { query.mockReset(); validateHost.mockClear(); });

describe('an account added with only its address and password', () => {
  it('gets imap.<domain> and smtp.<domain> on the standard ports', async () => {
    const row = rowOf(await insertParams({ name: 'Mail', email_address: 'me@contoso.example', auth_pass: 'secret' }));
    expect(row.imap_host).toBe('imap.contoso.example');
    expect(Number(row.imap_port)).toBe(993);
    expect(row.imap_tls).toBe(true);
    expect(row.smtp_host).toBe('smtp.contoso.example');
    expect(Number(row.smtp_port)).toBe(587);
    // The guessed hosts are validated like any other, so a guess cannot skip the check.
    expect(validateHost.mock.calls.map(call => call[0]).sort()).toEqual(['imap.contoso.example', 'smtp.contoso.example']);
  });

  it('keeps the servers the request states, guessing only what it leaves out', async () => {
    const row = rowOf(await insertParams({
      name: 'Mail', email_address: 'me@example.com', auth_pass: 'secret',
      imap_host: 'box.example.net', imap_port: 143,
    }));
    expect(row.imap_host).toBe('box.example.net');
    expect(Number(row.imap_port)).toBe(143);
    expect(row.imap_tls).toBe(false);
    expect(row.smtp_host).toBe('smtp.example.com');
  });

  it('guesses nothing for a protocol that does not use these servers', async () => {
    const row = rowOf(await insertParams({ name: 'Mail', email_address: 'me@example.com', auth_pass: 'secret', protocol: 'smtp' }));
    expect(row.imap_host).toBeNull();
    expect(row.smtp_host).toBeNull();
  });
});
