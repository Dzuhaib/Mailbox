import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guessMailServers, GUESSED_IMAP_PORT, GUESSED_SMTP_PORT } from './mailServerGuess.js';

test('an address on a domain with no preset is given imap. and smtp. in front of the domain', () => {
  assert.deepEqual(guessMailServers('me@contoso.example'), {
    imap_host: 'imap.contoso.example', imap_port: 993,
    smtp_host: 'smtp.contoso.example', smtp_port: 587,
  });
  assert.equal(GUESSED_IMAP_PORT, 993);
  assert.equal(GUESSED_SMTP_PORT, 587);
});

test('the domain is read case-insensitively, with space around it', () => {
  assert.equal(guessMailServers('  Me@Example.COM ').imap_host, 'imap.example.com');
});

test('an address that is not one has no servers to guess', () => {
  for (const value of ['', 'me', 'me@', 'me@localhost', null, undefined]) {
    assert.equal(guessMailServers(value), null);
  }
});
