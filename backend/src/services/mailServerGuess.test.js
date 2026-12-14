import { describe, expect, it } from 'vitest';
import { guessMailServers, mailDomain } from './mailServerGuess.js';

describe('guessing the servers of an address', () => {
  it('puts imap. and smtp. in front of the domain on the standard ports', () => {
    expect(guessMailServers('me@contoso.example')).toEqual({
      imap_host: 'imap.contoso.example', imap_port: 993,
      smtp_host: 'smtp.contoso.example', smtp_port: 587,
    });
  });

  it('reads the domain case-insensitively and ignores surrounding space', () => {
    expect(guessMailServers('  Me@Example.COM ')).toEqual({
      imap_host: 'imap.example.com', imap_port: 993,
      smtp_host: 'smtp.example.com', smtp_port: 587,
    });
  });

  it('has nothing to guess for something that is not an address', () => {
    for (const value of ['', 'me', 'me@', 'me@localhost', null, undefined]) {
      expect(guessMailServers(value)).toBeNull();
    }
  });

  it('exposes the domain it used', () => {
    expect(mailDomain('me@example.com')).toBe('example.com');
    expect(mailDomain('nope')).toBeNull();
  });
});
