# Getting started

A plain guide to getting MailFlow running and your own mailbox open in it. Two parts: the person
who runs the copy does Part 1 once, then every user does Part 2, and Part 3 is the day-to-day.

If you are the one running it, do all three parts. If a friend runs it for you, they do Part 1 and
send you an invite link — you start at Part 2.

---

## Part 1 — Start the copy (once, by whoever runs it)

You need:

- **Docker Desktop** installed and running. Get it from [docker.com](https://www.docker.com/products/docker-desktop/).
  On Windows, start "Docker Desktop" from the Start menu and wait until it says it is running.
- About 10 minutes the first time, most of it waiting for the build.

### 1. Download the code

Open a terminal (on Windows: "Git Bash", or PowerShell) and run:

```bash
git clone https://github.com/Dzuhaib/Mailbox.git mailbox
cd mailbox
```

### 2. Make the settings file

```bash
node scripts/first-run.mjs
```

That writes a file called `.env` with three random passwords and the address of your local copy.
You do not need to edit anything.

> Do not delete `.env`, and do not run this command twice on the same copy. It holds the key that
> unlocks the saved mailbox passwords. If you lose it, every saved password has to be typed again.

### 3. Start it

```bash
docker compose up -d --build
```

The first build takes a few minutes. When it finishes, the last lines say the containers started.

### 4. Open it

Go to **https://localhost** in your browser.

The browser will warn you that the connection is not private. This is normal for a copy on your
own computer — the certificate is made locally. Click **Advanced**, then **Proceed to localhost**.

You should now see the MailFlow sign-in page.

### 5. Make the first account

Click **Create account** and fill in:

| Box | What to put |
|---|---|
| Username | Anything you like, for example your first name |
| Password | Something you will remember, at least 8 characters |

Click **Register**. **The first account becomes the admin** — that is you.

### 6. Close the door

Nobody else should be able to make an account on your copy. Open **Settings → Users** and turn
**Open registration** off. From then on, people join only through an invite link you send them
(next step).

### 7. (Optional) Invite someone else

In **Settings → Users**, under **Invite a user**, type their email address and click **Send invite**.
The invite goes out by email if a mail account is set up; if it is not, MailFlow says so and you
click **Copy link** and send that yourself. The link works once and lasts 7 days.

> Joining your copy is not private from you. As the admin you hold the key that decrypts saved
> mailbox passwords, and you can read the database. If you would rather not, let them run their
> own copy by repeating Part 1 on their computer.

---

## Part 2 — Add your email (each user, once)

This is the step that connects your real mailbox to MailFlow. You need two things:

- **Your email address**, for example `you@example.com`
- **Your mailbox password** — the password for that mailbox from your mail provider. This is *not*
  the password you just made for MailFlow. Gmail, iCloud and Yahoo need a special "app password"
  (see the bottom of this guide).

### 1. Open the account settings

Click **Settings** (the gear icon), then **Accounts**, then **Add account**.

### 2. Type your address

Type your full email address and click **Continue**.

MailFlow looks at the address and works out the servers. For a normal mailbox on a hosting panel
(such as cPanel, Plesk or StackCP) it fills in `imap.yourdomain.com` and `smtp.yourdomain.com` on
ports 993 and 587 all by itself. If you and the person who set this up use the same mail provider,
this is already correct — you do not have to change anything.

### 3. Type your password

Type your mailbox password in the **Password / App password** box.

Leave **Mailbox to open** as it is. Leave the two SMTP username/password boxes empty — they are
only for the rare case where sending uses a different login than reading.

### 4. Click Add account

MailFlow connects straight away and starts downloading your mail. A large mailbox can take a
while; the folders appear first and fill up as mail arrives.

If it says the password is wrong or the server refused, see the bottom of this guide.

---

## Part 3 — Using it

- **Read:** click a folder on the left (Inbox, Sent, and the rest), then click a message.
- **Write:** click **Compose**, fill in To, Subject and the message, then Send.
- **Star, read, delete, move:** hover a message in the list and use the icons, or right-click /
  long-press for the menu.
- **More accounts:** repeat Part 2 under **Settings → Accounts**. All of them appear in one inbox.
- **Another device:** a copy running on your own computer is meant for that computer. To reach it
  from a phone or a second machine, run it on a server with a real domain and set `APP_URL` in
  `.env` to that address — see "Option B" in the README.

---

## If something does not work

| What you see | What it means | What to do |
|---|---|---|
| "This site can't be reached" | The containers are not running, or the port is taken | Run `docker compose ps`. If nothing is listed, run `docker compose up -d --build` again and read the last lines. If a port is busy, open `.env` and change `APP_PORT=443` to something free, like `APP_PORT=8443`, then run it again and open `https://localhost:8443` |
| The backend will not start; the log mentions `SESSION_SECRET`, `DB_PASSWORD` or `ENCRYPTION_KEY` | `.env` is missing or incomplete | Run `node scripts/first-run.mjs`, then `docker compose up -d --build` again |
| The browser says the certificate is not private | Normal for a local copy | **Advanced → Proceed** |
| "Username or password" wrong when reading mail | You typed the MailFlow password instead of the mailbox password, or the provider wants an app password | Use the password for the mailbox itself. For Gmail and iCloud, make an app password (below) |
| It connects, but no mail appears | The provider blocks IMAP, or the folder list is still loading | Check the provider's settings (Gmail: enable IMAP; Outlook.com: **Settings → Mail → Forwarding and IMAP → Let devices and apps use IMAP**) |
| "Too many connections" or similar | The provider limits how many connections one mailbox may open | Close MailFlow in other tabs and other mail apps, wait a minute, then click Try again on the account row |
| Sending fails but reading works | The outgoing server needs its own login | In the account, fill in the **SMTP username** and **SMTP password** boxes |

### App passwords (Gmail, iCloud, Yahoo)

These providers do not accept your normal password from a mail app. They give you a one-use
password for that instead.

- **Gmail:** turn on 2-Step Verification at [myaccount.google.com/security](https://myaccount.google.com/security),
  then make an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
  Paste the 16 characters it shows.
- **iCloud:** [appleid.apple.com](https://appleid.apple.com) → **Sign-In and Security** →
  **App-Specific Passwords** → create one.
- **Yahoo:** [account.yahoo.com](https://account.yahoo.com) → **Account Security** → **Generate app password**.
- **Outlook.com / Hotmail:** these use a "Sign in with Microsoft" button instead of a password.
  When you type an Outlook address, MailFlow offers that button — click it and sign in on
  Microsoft's own page.

### Stopping and starting again

```bash
docker compose stop     # stop it, mail is kept
docker compose up -d    # start it again
```

Your mail, accounts and settings stay in Docker's own storage. Do not run
`docker compose down -v` — the `-v` deletes that storage, including the database, and your copy
comes back empty.
