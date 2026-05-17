# Security Policy

MoneyOS Local is a finance app where data privacy and credential safety are core to the product. If you've found a security issue, we'd genuinely like to know — and we'll work with you to fix it responsibly.

## Reporting a vulnerability

**Please do NOT open a public GitHub issue for security problems.** Public issues make the exploit available to anyone watching the repo before a fix is shipped.

Instead, report security issues by **opening a private security advisory** on GitHub:

1. Go to the repo's **Security** tab → **Report a vulnerability** → fill in the form
2. Or email the maintainer directly (see the repo's `package.json` or About page for the address)

Include in your report:

- A clear description of the vulnerability
- Steps to reproduce (ideally a proof-of-concept)
- The version / commit you tested against
- Your assessment of the impact

We aim to respond within **7 days** and ship a fix within **30 days** for confirmed high-severity issues. You'll be credited in the release notes (unless you'd rather stay anonymous).

## Scope — what we care about

✅ **In scope:**
- Authentication bypasses (logging in without the right password, recovery codes, or session)
- Session token forgery, theft, or fixation
- SQL injection, NoSQL injection, XSS, CSRF
- Data leakage across profiles (one profile reading another's data)
- Brute force protection bypasses
- Cryptographic weaknesses in password hashing or session signing
- Privilege escalation between profiles
- Path traversal, command injection
- Vulnerabilities in our dependency chain that affect our usage

❌ **Out of scope:**
- Anything that requires physical access to an unlocked machine (we explicitly document we don't protect against this — see [README §9](README.md#9-privacy--security-model))
- Vulnerabilities in Ollama, Node.js, or Prisma itself (report those upstream)
- Issues that require the user to install untrusted code (e.g. malicious npm package)
- Reading the `prisma/dev.db` file directly from disk — this is documented and intentional; we recommend FileVault / BitLocker for at-rest protection
- "I forgot my password and there's no email reset" — also documented as a deliberate design choice
- Brute-force attacks that take > 1 year with our lockout in place

## What you should NOT do

- Don't access, modify, or exfiltrate data that isn't yours during testing
- Don't run automated scanners against production deployments of MoneyOS Local without permission (it's a local-only app, but if someone has hosted it on a public server, that's their setup — not ours to authorize)
- Don't social-engineer maintainers or other users

## Our security commitments

When we ship MoneyOS Local releases, we:

- Run `npm audit` against all releases and fix high-severity findings before tagging
- Keep `bcrypt` rounds at ≥ 12 and reject passwords flagged by our built-in blocklist
- Sign session cookies with HMAC-SHA-256 over a 96-character secret
- Apply progressive lockout (5/10/15 wrong attempts → 5min/30min/4h locks) on all authentication-sensitive endpoints
- Use constant-time delays on failed unlock/recovery attempts to slow timing attacks
- Scope every data query by `profileId` server-side — clients can never request another profile's data

## Threat model (summarized)

A complete threat-model table lives in the README under [§9 · What this protects against vs. what it doesn't](README.md#what-this-protects-against-vs-what-it-doesnt). We're explicit about what's protected and what isn't.

## Disclosure timeline

We aim for **coordinated disclosure**:

1. Day 0 — you report privately
2. Day 1-7 — we acknowledge and triage
3. Day 7-30 — fix shipped (high severity) or planned (lower severity)
4. After a fix ships — you can publish your write-up. We'll mirror it in our release notes.

Thanks for helping keep MoneyOS Local safe.
