// The servers an address on a domain with no preset most likely uses, filled into the add
// account form so a mailbox on a hosting panel needs only the address and the password.
//
// Mirrors backend/src/services/mailServerGuess.js: imap.<domain> and smtp.<domain> on 993/587,
// which is what cPanel, Plesk and most self-hosted mail hand out. A guess is never trusted on
// its own — the form shows it, the user can change it, and the backend validates and connects
// before anything is stored as working.
import { emailDomain } from './providerDetect.js';

export const GUESSED_IMAP_PORT = 993;
export const GUESSED_SMTP_PORT = 587;

// { imap_host, imap_port, smtp_host, smtp_port }, or null for something that is not an address.
export function guessMailServers(email) {
  const domain = emailDomain(email);
  if (!domain) return null;
  return {
    imap_host: `imap.${domain}`,
    imap_port: GUESSED_IMAP_PORT,
    smtp_host: `smtp.${domain}`,
    smtp_port: GUESSED_SMTP_PORT,
  };
}
