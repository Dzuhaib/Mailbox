// The IMAP and SMTP servers a mailbox on an unknown domain most likely uses.
//
// Hosting panels (cPanel, Plesk, Hostinger, PurelyMail-style self-hosted mail) give every
// mailbox on a domain the same two hostnames on the standard ports, imap.<domain> and
// smtp.<domain>. Guessing them from the address means adding an account needs the address
// and the password and nothing else, which is what most people can actually supply. A guess
// is only ever a starting point: the routes still validate the host and the connection
// either works or fails loudly.
//
// A custom domain hosted at Gmail, Outlook or another provider is guessed here too (imap.<domain>
// does not exist there) because the address alone cannot tell the two apart without an MX
// lookup, and the form shows the guess for the user to correct.

export const GUESSED_IMAP_PORT = 993;
export const GUESSED_SMTP_PORT = 587;

const ADDRESS = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/;

export function mailDomain(emailAddress) {
  const match = String(emailAddress ?? '').trim().toLowerCase().match(ADDRESS);
  return match ? match[1] : null;
}

// { imap_host, imap_port, smtp_host, smtp_port }, or null for something that is not an address.
export function guessMailServers(emailAddress) {
  const domain = mailDomain(emailAddress);
  if (!domain) return null;
  return {
    imap_host: `imap.${domain}`,
    imap_port: GUESSED_IMAP_PORT,
    smtp_host: `smtp.${domain}`,
    smtp_port: GUESSED_SMTP_PORT,
  };
}
