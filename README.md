<div align="center">

# 💸 MoneyOS Local

### Your money. Your laptop. Your AI. No cloud.

[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg?style=flat-square)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Ollama](https://img.shields.io/badge/Ollama-local%20LLM-6366f1?style=flat-square)](https://ollama.com)
[![Privacy](https://img.shields.io/badge/Local--first-100%25%20offline-10b981?style=flat-square)](#8-privacy--security-model)

**Track money. Predict cashflow. Chat with a private AI coach — without your bank statements, salary, EMIs or investments ever leaving your laptop.**

[Install](#1-how-to-install-and-run) · [Requirements](#2-system-requirements) · [Features](#5-every-section-explained) · [Privacy](#9-privacy--security-model) · [License](#14-license--disclaimer)

</div>

---

> 💡 **Why this exists.** Pasting financial details into ChatGPT, Claude, or Gemini sends your salary, debts, and spending habits to a third-party server you don't control. MoneyOS Local solves that — a complete fintech-grade dashboard that runs entirely on your machine, with a real LLM coach powered by [Ollama](https://ollama.com) running locally too. The only network request this app can make is to `localhost:11434`. That's the whole pitch.

## Table of contents

1. [How to install and run](#1-how-to-install-and-run)
2. [System requirements](#2-system-requirements)
3. [What the launcher does (step by step)](#3-what-the-launcher-does-step-by-step)
4. [The first 60 seconds after the app opens](#4-the-first-60-seconds-after-the-app-opens)
5. [How to navigate the app](#5-how-to-navigate-the-app)
6. [Every section, explained](#6-every-section-explained)
   - [Dashboard](#dashboard)
   - [Daily Register](#daily-register)
   - [Imports](#imports)
   - [Accounts](#accounts)
   - [Assets](#assets)
   - [Liabilities](#liabilities)
   - [Investments](#investments)
   - [Subscriptions & Bills](#subscriptions--bills)
   - [AI Money Coach](#ai-money-coach)
   - [Analytics](#analytics)
   - [Predictions](#predictions)
   - [Reports](#reports)
   - [Settings](#settings)
   - [Profiles](#profiles)
7. [Common workflows](#7-common-workflows)
8. [Keyboard shortcuts](#8-keyboard-shortcuts)
9. [Privacy & security model](#9-privacy--security-model)
10. [The Financial Health Score, explained](#10-the-financial-health-score-explained)
11. [How MoneyOS Local compares](#11-how-moneyos-local-compares)
12. [Tech stack & architecture](#12-tech-stack--architecture)
13. [Troubleshooting](#13-troubleshooting)
14. [Roadmap](#14-roadmap)
15. [Project structure](#15-project-structure)
16. [License & disclaimer](#16-license--disclaimer)

---

## 1. How to install and run

Three one-click launchers ship in the repo. Pick yours, double-click, done.

| OS | File | How |
|---|---|---|
| 🍎 macOS 11+ | `launch-mac.command` | Double-click in Finder |
| 🪟 Windows 10/11 | `launch-windows.bat` | Double-click in Explorer |
| 🐧 Linux (Ubuntu/Fedora/Arch) | `launch-linux.sh` | `bash launch-linux.sh` |

The first run takes 5–8 minutes (downloads the LLM model). Every run after is 5–10 seconds.

See **[INSTALL.md](INSTALL.md)** for OS-specific gotchas (Gatekeeper warning on Mac, SmartScreen on Windows, `winget` fallback, etc.) and the manual install path if you'd rather drive things yourself.

---

## 2. System requirements

### Minimum to run the app (with built-in Mock AI, no Ollama)

The app itself is featherweight — Next.js, SQLite, and a Prisma client. Without Ollama you can run MoneyOS on almost anything from the last decade.

| Resource | Minimum | Notes |
|---|---|---|
| **CPU** | Any 64-bit CPU from ~2015+ | Apple Silicon, Intel, AMD, ARM all fine |
| **RAM** | 4 GB | Dev server uses ~500 MB; SQLite uses negligible |
| **Disk** | ~1 GB free | Node modules (~500 MB) + app + DB |
| **OS** | macOS 11+, Windows 10+, any recent Linux | |
| **Node.js** | 18+ | Auto-installed by the launcher |
| **Browser** | Anything from the last 3 years | Chrome, Safari, Firefox, Edge, Brave, Arc — all good |

With Mock AI, the AI Coach uses deterministic rules over your data. Still useful, still personalized, just less "chatty."

### Recommended: with a local LLM via Ollama

The launcher downloads `llama3.2:3b` by default — a great middle-ground that fits comfortably on most laptops. **Pick a different model in `.env` (`OLLAMA_MODEL=`) and `ollama pull <name>` to override.**

| Model | Size on disk | RAM needed | Speed on M1 Pro | Speed on Intel i5 (CPU only) | Best for |
|---|---:|---:|---|---|---|
| `qwen2.5:0.5b` | 0.4 GB | 2 GB | ⚡⚡⚡⚡ ~100 tok/s | ⚡⚡⚡ ~40 tok/s | Toaster-grade laptops, instant categorization |
| `gemma2:2b` | 1.6 GB | 4 GB | ⚡⚡⚡⚡ ~75 tok/s | ⚡⚡ ~20 tok/s | Snappy answers on 8 GB machines |
| `qwen2.5:3b` | 1.9 GB | 4 GB | ⚡⚡⚡ ~50 tok/s | ⚡⚡ ~15 tok/s | Balanced — newer architecture |
| **`llama3.2:3b` (default)** | 2.0 GB | 4 GB | ⚡⚡⚡ ~50 tok/s | ⚡⚡ ~15 tok/s | **Best quality/size tradeoff** |
| `phi3.5:3.8b` | 2.2 GB | 6 GB | ⚡⚡⚡ ~45 tok/s | ⚡ ~10 tok/s | Strong reasoning, slightly slower |
| `mistral:7b` | 4.4 GB | 8 GB | ⚡⚡ ~25 tok/s | ⚡ ~5 tok/s | Detailed long-form answers |
| `llama3.1:8b` | 4.7 GB | 8 GB | ⚡⚡ ~22 tok/s | ⚡ ~5 tok/s | Highest 8B quality |
| `qwen2.5:7b` | 4.7 GB | 8 GB | ⚡⚡ ~25 tok/s | ⚡ ~5 tok/s | Best small-model reasoning |
| `qwen2.5:14b` | 9 GB | 16 GB | ⚡ ~12 tok/s | 🐌 ~2 tok/s | High-end laptops, near-frontier quality |
| `llama3.1:70b` | 40 GB | 64 GB | needs GPU | not viable | Workstations only |

Speeds are rough — they vary with prompt length, context size, quantization (Ollama serves Q4 by default), and thermal headroom. Apple Silicon's unified memory makes it noticeably faster than discrete-CPU machines at the same nominal spec.

### Recommended laptop specs by use case

| You have… | Recommended Ollama model | What to expect |
|---|---|---|
| **8 GB RAM laptop** (typical office laptop) | `llama3.2:3b` (default) or `gemma2:2b` | Coach replies in 2–6 seconds. App stays responsive. |
| **16 GB RAM laptop** (most M1/M2 Air, mid-range Windows) | `qwen2.5:7b` or `llama3.1:8b` | Coach replies in 3–8 seconds, noticeably smarter |
| **32 GB+ RAM** (M-series Pro/Max, dev workstations) | `qwen2.5:14b` | Near-cloud quality, 5–12 second replies |
| **Apple Silicon (any M-series)** | Run one tier higher than RAM alone suggests | Unified memory + Neural Engine punches above weight |
| **NVIDIA GPU (≥6 GB VRAM)** | 7B–14B models with GPU acceleration | Dramatic speedup; check `ollama run --verbose` for GPU usage |
| **No Ollama / very thin laptop** | None — leave Mock AI on | App fully functional, just less conversational coach |

### Disk space planning

| Scenario | Total disk needed |
|---|---|
| App only (no Ollama, no model) | ~1 GB |
| App + Ollama + 3B model (default) | ~3 GB |
| App + Ollama + 7B model | ~6 GB |
| App + Ollama + 14B model | ~11 GB |

The launcher checks free disk before pulling a model. If you have <3 GB free, it skips the model download and falls back to Mock AI rather than fail half-way.

### Changing the model after install

```bash
# Pull whatever model you want (one-time)
ollama pull qwen2.5:7b

# Tell MoneyOS to use it — edit .env in this folder
OLLAMA_MODEL="qwen2.5:7b"

# Restart the app (Ctrl+C in the launcher terminal, then re-launch)
```

Or update from the UI: **Settings → AI Coach → Ollama model**. The change takes effect on the next coach query.

---

## 3. What the launcher does (step by step)

The launcher is just a shell script — auditable, no magic. Here's what happens when you double-click it:

| # | Step | When it runs |
|---|---|---|
| 1 | Detects your OS and the available package manager (Homebrew / winget / apt-dnf-pacman) | every run |
| 2 | Installs **Homebrew** if missing (Mac only) — uses the official curl installer | first run only |
| 3 | Installs **Node.js ≥18** — required to run Next.js | first run only |
| 4 | Installs **Ollama** binary — for the local LLM | first run only |
| 5 | Registers Ollama as a **background service that auto-starts on login** — so you never have to manually `ollama serve` again | first run only |
| 6 | Downloads the default LLM model **`llama3.2:3b`** (~2 GB) — falls back to Mock AI if disk space is tight | first run only |
| 7 | Generates a fresh **96-character `SESSION_SECRET`** and writes it to `.env` (used to HMAC-sign your login cookies) | first run only |
| 8 | Runs **`npm install`** — pulls in ~287 packages including Prisma, Next.js, Recharts | first run, then cached |
| 9 | Creates the local **SQLite database** at `prisma/dev.db` and seeds the default expense/income/investment categories | first run only |
| 10 | Starts the **Next.js dev server** and opens your browser at `http://localhost:3000` | every run |

When the launcher finishes, your default browser opens to **MoneyOS**. You're done with setup — everything from here happens inside the browser.

**To stop the app:** press `Ctrl+C` in the terminal/cmd window the launcher opened. Ollama keeps running as a background service (stop it separately — see [Troubleshooting](#13-troubleshooting)).

---

## 4. The first 60 seconds after the app opens

Once the launcher opens your browser, you land on **the landing page**. Click the big **"Launch"** or **"Set up locally"** button. This kicks off a 5-step setup wizard.

### Step 1 · Welcome

Just confirms what MoneyOS is (no account, no email, no cloud). Click **Continue**.

### Step 2 · About you

Three fields:
- **Your name** — used for personalization (the AI Coach addresses you by this name)
- **Currency** — INR / USD / EUR / GBP / JPY / AUD / CAD / SGD / AED (locks display formatting; change later in Settings)
- **Country** — used for category defaults

### Step 3 · Create a password

This is the password that protects your data on this device. Requirements:

- **Minimum 12 characters**
- **Mix at least 3 of:** lowercase, uppercase, digits, symbols — OR be 16+ characters long
- **Not a commonly leaked password** (we check against a built-in blocklist)
- **No keyboard runs** like `qwerty` or `12345`
- **Doesn't contain your name**

The strength meter updates as you type. **Aim for "Strong" or "Very strong"** (green bar, 65+ score).

> 💡 **Tip:** A passphrase like `salt mango quietly cricket plate` is easier to remember *and* dramatically stronger than a short cryptic password.

Confirm by typing it again. Both must match exactly.

### Step 4 · Save your recovery codes

After you submit, the wizard generates **10 single-use recovery codes** that look like `J5SS-23XX-XM77`. **This is the only time they're shown.**

Three buttons let you save them:
- **Copy all** — to your clipboard, paste into a password manager
- **Download .txt** — saves a text file
- **Print** — opens a print-ready page

Pick **at least one**. Tick the "I've saved these codes" checkbox to continue.

**Why this matters:** if you forget your password and don't have these codes, the only way back into your profile is to delete it (losing all data inside). There's no email reset, no Apple ID, no "I forgot my password" button that magically works — that's the trade-off for true local-only data.

### Step 5 · Done

You're in. Click **Personalize** to continue to a quick 7-step onboarding (income, goals, risk preference, AI tone), then you land on the **Dashboard**.

If your dashboard is empty, you'll see a card with three buttons:
- **Add transaction** — opens Quick Add
- **Import file** — go to the Imports page
- **Load demo data** — populates ~200 fake transactions + accounts + assets + debts + investments + subscriptions for evaluation

---

## 5. How to navigate the app

### The left sidebar — primary navigation

| Group | Pages |
|---|---|
| **Overview** | Dashboard · Daily Register · Imports |
| **Money** | Accounts · Assets · Liabilities · Investments · Subs & Bills |
| **Intelligence** | AI Coach · Analytics · Predictions · Reports |
| **System** | Settings |

Click any item to jump to that page. The active page is highlighted with a subtle gradient.

### The top bar — global controls

- **Page title** on the left
- **AI badge** — shows whether Ollama is connected (`Ollama · llama3.2:3b`) or Mock AI is in use
- **Privacy badge** — `Local Only`
- **Quick Add button** — opens the universal transaction entry dialog. Also bound to `⌘K` / `Ctrl+K` from any page
- **Profile chip** — your name; click to go to the Profiles page
- **Lock icon** — instantly locks the app

### Idle auto-lock

The app locks itself automatically after **15 minutes of no activity** (configurable in Settings → Security). You'll be sent to the Unlock screen and need to enter your password again.

---

## 6. Every section, explained

### Dashboard

**URL:** `/dashboard` · **Sidebar:** Overview → Dashboard

Your finance command center. Eight stat cards on top, then charts and lists below.

| Stat card | What it shows |
|---|---|
| **Net worth** | `Total assets - Total liabilities` |
| **Monthly income** | Sum of income transactions this month |
| **Monthly expense** | Sum of expense transactions this month |
| **Savings** | `Income - Expense`, with rate as % of income |
| **Total assets** | Everything you own (Assets page total) |
| **Total liabilities** | Everything you owe (Liabilities page total) |
| **Burn rate** | Monthly expense |
| **Emergency runway** | Liquid assets ÷ avg monthly expense, in months |

Below the stats:
- **Cashflow chart** — 6-month income vs expense, animated
- **Financial Health Score ring** — 0–100 score with band and the top 4 contributing factors
- **AI Insight of the Day** — personalized suggestions from your data
- **Next-month forecast** — projected expense via linear regression
- **Top expense categories** — pie chart
- **Upcoming bills & EMIs** — next 14 days
- **Risk alerts** — automatic warnings (low savings, high DTI, no emergency fund, credit card debt, subscription leakage)
- **Recent transactions** — last 12
- **Expense heatmap** — 90-day grid, darker = bigger spending day
- **Suggested debt priority** — avalanche method
- **Cash shortage risk** — 3-month outlook

---

### Daily Register

**URL:** `/register` · **Sidebar:** Overview → Daily Register · **Shortcut:** `⌘K` from anywhere

Where you log transactions and review the timeline.

**Quick Add** is the headline feature: type a natural-language sentence and it parses everything:

| Input | Parsed as |
|---|---|
| `swiggy 420 yesterday with card` | Expense · Food · Swiggy · Yesterday · CARD |
| `salary 120000` | Income · Salary · today |
| `uber 280` | Expense · Travel · Uber · today |
| `sip 15000 mirae asset` | Investment · SIP · Mirae Asset |
| `rent 28000 monday` | Expense · Rent · last Monday |
| `amazon 1200 #personal` | Expense · Shopping · Amazon · #personal tag |
| `bigbasket 1500 with upi #household` | Expense · Groceries · UPI · #household |

After parsing you see colored chips. Click any chip to override. Click **"Details"** for the rest (account, notes, recurring, tags, reference). Press **Enter** to save, or tick **Save & add another** for batch entry.

**Below Quick Add:**
- **Month summary** — Income / Expense / Invested / Net
- **Search + filters** — collapsed by default; expand via **"Filters"**
- **Timeline** — grouped by day with day-totals
- **Bulk delete** — tick rows, then **Delete N**

---

### Imports

**URL:** `/imports` · **Sidebar:** Overview → Imports

Bring in transactions from CSV or XLSX files (most bank statements).

**How:**
1. Drag a `.csv` or `.xlsx` file onto the drop zone (or click to browse)
2. The app auto-detects column mappings for common Indian bank formats (HDFC, ICICI, SBI, Axis, Kotak) and most international formats
3. Confirm or correct the mapping — supported columns: `date`, `description`/`narration`/`particulars`, `debit`/`withdrawal`, `credit`/`deposit`, `amount` (signed), `balance`, `merchant`, `category`
4. Preview the first 12 rows
5. Click **Import** — auto-categorizes via built-in rules, detects duplicates against your last 6 months, saves the rest

**Parsing happens in your browser** — the file never leaves your laptop, not even to your own Ollama.

---

### Accounts

**URL:** `/accounts` · **Sidebar:** Money → Accounts

Track every place your money lives: bank, cash, credit cards, wallets, investment accounts, loan accounts.

Form: just Name, Type, Current balance by default. Click **"More options"** for institution, opening balance, notes, active toggle.

---

### Assets

**URL:** `/assets` · **Sidebar:** Money → Assets

Bank Balance · Cash · Gold · Property · Vehicle · Mutual Fund · Stock · FD/RD · Crypto · Other.

Editable table + allocation pie chart by type.

---

### Liabilities

**URL:** `/liabilities` · **Sidebar:** Money → Liabilities

Personal Loan · Home Loan · Vehicle Loan · Credit Card · Money Borrowed · EMI · Other.

Form shows two fields by default (Name + Outstanding) — click **"Loan details"** for rate, EMI, tenure, lender. Page includes a payoff-priority sidebar (avalanche method), EMI calendar, and debt waterfall chart.

---

### Investments

**URL:** `/investments` · **Sidebar:** Money → Investments

SIP · Lumpsum · Mutual Fund · Stock · FD/RD · Gold · Crypto · Other. Each with invested, current value, optional units, risk, start date. Portfolio table with per-holding gain %, allocation pie, risk distribution.

---

### Subscriptions & Bills

**URL:** `/subscriptions` · **Sidebar:** Money → Subs & Bills

**Subscriptions tab** — recurring services. Toggle active/inactive without deleting. Page shows monthly equivalent, annual leakage projection, and a savings suggestion if you have 5+ subs.

**Bills tab** — utilities, rent, insurance, EMIs. Mark **Paid** with one click. Overdue bills float to the top in red.

---

### AI Money Coach

**URL:** `/coach` · **Sidebar:** Intelligence → AI Coach

A ChatGPT-style chat that has access to your full data: transactions, accounts, assets, debts, investments, subscriptions, metrics.

- If **Ollama is running**, your question goes to `localhost:11434` and back. Nothing leaves your machine.
- If Ollama isn't reachable, the **Mock AI** falls back to deterministic answers built from your data.

7 suggested prompts to start, or type your own.

**Safety wording**: every response includes a reminder like _"This is an estimate. I'm not a certified financial advisor — please verify before making financial decisions."_

---

### Analytics

**URL:** `/analytics` · **Sidebar:** Intelligence → Analytics

- Income vs Expense (6-month area)
- Savings rate trend
- Category breakdown (pie + horizontal bar)
- Top merchants ranked
- 90-day expense heatmap
- Fixed vs Variable split
- 24-month net worth projection
- Budget vs Actual per category
- Top 10 expenses

---

### Predictions

**URL:** `/predictions` · **Sidebar:** Intelligence → Predictions

**Deterministic forecasts** computed by code, not by the LLM.

| Forecast | Method |
|---|---|
| Next month expense | Linear regression over last 6 months |
| Projected savings | Avg income − projected expense |
| 12-month savings projection | Compounded over 12 months |
| Emergency runway | Liquid assets ÷ avg monthly expense |
| Cash shortage risk | Liquid + projected income − projected expense − upcoming bills, 3 months |
| Debt payoff timeline | Amortization formula at current EMI |
| Net worth projection | Compounded over 24 months |
| Recurring leakage | Sum of active subs × 12 months |

---

### Reports

**URL:** `/reports` · **Sidebar:** Intelligence → Reports

| Report | Formats |
|---|---|
| **Monthly Finance Report** (with optional AI narrative) | HTML · XLSX · CSV |
| **Yearly Finance Report** | HTML · XLSX · CSV |
| **Transaction Report** | HTML · XLSX · CSV |
| **Asset Report** | HTML · XLSX · CSV |
| **Liability Report** | HTML · XLSX · CSV |
| **Investment Report** | HTML · XLSX · CSV |
| **Subscription Leakage Report** | HTML · XLSX · CSV |
| **Financial Health Report** | HTML · XLSX · CSV |

HTML reports use a custom dark fintech theme and print beautifully (`Cmd+P` / `Ctrl+P`).

---

### Settings

**URL:** `/settings` · **Sidebar:** System → Settings

**Security** (top) — Change password · Recovery codes (count + regenerate) · Auto-lock timeout · Link to Profiles
**Profile** — name, currency, country, monthly income, coach tone, risk preference (auto-saves)
**AI Coach** — Ollama model name, force-Mock-AI toggle
**Data** — JSON backup (excludes credentials), wipe profile data
**What we protect** — privacy summary

---

### Profiles

**URL:** `/profiles` · **Sidebar:** click your name in the topbar

Multiple profiles can share one MoneyOS install — each with its own password, recovery codes, and data, fully isolated via foreign-key scoping in the database.

- List all profiles, active one highlighted
- Rename the active profile
- Delete any profile (requires that profile's password)
- **Add another profile** — opens `/setup?add=1` for a fresh wizard
- **Switch profile** — locks current session, sends to unlock screen

---

## 7. Common workflows

### 7.1 — Add a transaction

1. From any page, press **`⌘K`** / **`Ctrl+K`** — or click **Quick Add** in the topbar
2. Type: `swiggy 420 yesterday with card`
3. Verify the chips (amount, category, date, merchant, payment method)
4. Press **Enter**

Tick **Save & add another** for batch entry.

### 7.2 — Import a bank statement

1. Sidebar → **Imports**
2. Drag your CSV/XLSX onto the drop zone
3. Confirm the auto-detected mapping
4. Pick target account (optional) → **Import**

Duplicates against your last 6 months are auto-skipped.

### 7.3 — Ask the AI Coach

1. Sidebar → **AI Coach**
2. Click a suggested prompt, or type your own
3. Enter

The badge at top-right tells you whether the answer came from Ollama or Mock AI.

### 7.4 — Change your password

1. Settings → Security → **Change** next to Password
2. Current password → new password (meets complexity) → confirm
3. Tick **"Also generate fresh recovery codes"** (recommended) → Save

### 7.5 — Forgot your password

1. Lock screen → **Forgot password?**
2. Pick your profile
3. Enter a recovery code → set new password → you're in

If you have **zero codes**, use **"No codes? Delete profile and start over"** — erases the profile, sends you back to setup.

### 7.6 — Export a monthly report

1. Sidebar → **Reports**
2. **Monthly Finance Report** → **Generate with AI narrative** for the AI-summarized version, or pick HTML/XLSX/CSV directly
3. HTML opens in a new tab — `Cmd+P` / `Ctrl+P` for PDF

### 7.7 — Add another profile (multi-user)

1. Topbar → click your profile chip → **Profiles**
2. **"Add another profile"** card → setup wizard for the new profile
3. To switch: **"Lock & switch"** card

### 7.8 — Lock the app immediately

- Click the **lock icon** in the topbar (rightmost)
- Or wait 15 minutes idle (configurable)

### 7.9 — Back up all your data

- Settings → **Data → Backup as JSON → Download** (excludes credentials)
- Or simpler: copy `prisma/dev.db` to a safe place. That's the entire app's state.

### 7.10 — Wipe everything for this profile

Settings → Data → **Wipe all data in this profile → Reset** → password to confirm. Keeps the profile + password, deletes everything else.

### 7.11 — Switch from Mock AI to Ollama (or vice versa)

- **Use Ollama:** make sure `ollama serve` is running. Settings → AI Coach → toggle **Force Mock AI** off.
- **Force Mock AI:** Settings → AI Coach → toggle **Force Mock AI** on.
- **Change Ollama model:** edit the model name field in Settings → AI Coach.

---

## 8. Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open Quick Add transaction dialog |
| `Enter` | Submit current form |
| `Cmd+P` / `Ctrl+P` | Print page (great for HTML reports) |
| `Esc` | Close any dialog |

---

## 9. Privacy & security model

### Privacy in one sentence

> Your data lives only in `prisma/dev.db` on this machine. Period.

- No cloud sync · no account · no telemetry · no analytics
- No external API key required (no OpenAI, Anthropic, Google)
- The only outbound network request the app can make is to `http://localhost:11434` (your local Ollama), and only when you opt in
- Export your data as JSON anytime. Wipe it with one click. Or just delete `prisma/dev.db`.

### Authentication details

- **Password hash:** bcrypt, 12 rounds — never logged, never returned by any API
- **Sessions:** HMAC-signed httpOnly cookies (lax sameSite). 8-hour sliding window + 15-min idle auto-lock (configurable)
- **Strong password validation:** ≥12 chars, mix of 3 character classes (or 16+ length), common-password blocklist, keyboard pattern detection
- **10 recovery codes:** single-use, bcrypt-hashed, generated once at setup, shown once
- **Progressive lockout:** 5 wrong → 5min, 10 wrong → 30min, 15 wrong → 4h. Correct password rejected during lockout
- **Constant-time delays** on failed unlock and recovery attempts (~400ms) to slow timing attacks
- **Multi-profile isolation:** every data table scoped by `profileId` — no cross-profile leakage

### What this protects against vs. what it doesn't

| Threat | Protection |
|---|---|
| Someone briefly using your unlocked laptop | ✅ 15-min idle auto-lock + manual lock button |
| Brute-force on your password via the API | ✅ Progressive lockout + constant-time delays |
| Two people sharing a laptop seeing each other's data | ✅ Separate profiles with separate passwords |
| Session cookie stolen via XSS | ✅ httpOnly cookie, unreadable from JS |
| Picking a weak/leaked password | ✅ Setup refuses it |
| **Someone copies `prisma/dev.db` off the laptop** | ❌ The SQLite file is plain bytes. Enable **macOS FileVault / Windows BitLocker / Linux LUKS** for at-rest encryption. |
| You forget your password and lose recovery codes | ⚠️ No backdoor by design. Delete profile and re-import data. |

---

## 10. The Financial Health Score, explained

A 0–100 score weighted across 7 factors:

| Factor | Weight | What's measured |
|---|---|---|
| Savings rate | 25% | % of income saved this month |
| Debt-to-income | 20% | EMIs as % of monthly income |
| Emergency fund | 20% | Liquid assets ÷ monthly expenses, in months |
| Expense stability | 10% | Month-on-month variability |
| Net worth trend | 10% | Positive net worth + positive savings? |
| Recurring burden | 10% | Subscriptions as % of income |
| Investment consistency | 5% | Did you invest in ≥3 of the last 3 months? |

**Bands:** 80+ excellent · 65+ good · 50+ fair · 35+ poor · <35 critical.

Dashboard shows the score ring + the top 4 weakest factors. Reports → **Financial Health Report** exports the full breakdown.

---

## 11. How MoneyOS Local compares

| | **MoneyOS Local** | Monarch Money | Copilot Money | YNAB | ChatGPT for finance |
|---|---|---|---|---|---|
| Price | **Free, MIT** | $14.99/mo | $13/mo | $14.99/mo | $20/mo+ |
| Data storage | **Your laptop (SQLite)** | Cloud (Plaid) | Cloud (Plaid) | Cloud | OpenAI servers |
| Account required | **None** | Yes | Yes | Yes | Yes |
| Bank statement sent to a 3rd party | **Never** | Always | Always | Always | Yes, every time |
| Works offline | **Yes** | No | No | No | No |
| AI coach | **Yes — local LLM** | Limited | No | No | Yes, but cloud |
| Open source | **Yes** | No | No | No | No |
| Self-hostable | **It already is** | No | No | No | No |
| Bank auto-sync (Plaid) | No — manual entry / CSV import | Yes | Yes | Limited | No |
| What you give up | Auto-sync convenience | Privacy & data ownership | Privacy & data ownership | Privacy & money | Privacy of your finances |

**Honest trade-off:** Plaid integration is the one thing cloud apps do that we can't (it requires per-bank credential brokers that only make sense as cloud services). MoneyOS Local fills that gap with **excellent CSV/XLSX import** that auto-detects common bank formats and AI-categorizes everything. Once a month, download a statement, drop it in. That's the friction tax for keeping your data.

---

## 12. Tech stack & architecture

| Layer | Tech |
|---|---|
| **Frontend framework** | Next.js 14 (App Router) · React 18 · TypeScript 5 |
| **Styling** | Tailwind CSS · shadcn/ui · Framer Motion |
| **Charts** | Recharts |
| **Database** | SQLite via Prisma 5 ORM |
| **Auth** | bcryptjs · HMAC-signed cookies · zero external auth providers |
| **LLM** | Ollama (local) with deterministic Mock AI fallback |
| **Import** | PapaParse (CSV) · xlsx (Excel) |
| **Exports** | Custom HTML report theme · multi-sheet XLSX · CSV |

### Architecture principle: deterministic math, LLM for words

All financial calculations — totals, ratios, forecasts, health scores, payoff timelines — are computed by code in `lib/finance-metrics.ts` and `lib/forecasting.ts`. The LLM is **only** used for:

- Transaction categorization from descriptions
- Plain-English explanations of pre-computed numbers
- Personalized suggestions
- Free-form Q&A grounded in your data
- Report narratives

This means the math is always correct, even when the LLM hallucinates. Numbers come from code; words come from the model.

---

## 13. Troubleshooting

### "Port 3000 is already in use"

```bash
# Mac/Linux
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <pid> /F

# Or use a different port
PORT=3001 npm run dev
```

### AI Coach shows "Mock AI" even though Ollama is installed

```bash
# Mac
brew services list | grep ollama         # should say "started"
brew services restart ollama

# Windows: open Ollama tray app from Start menu
# Linux
sudo systemctl restart ollama
```

Verify: `curl http://localhost:11434/api/tags` should return JSON.

### Forgot password and no recovery codes

No backdoor — from the lock screen → **Forgot password** → **No codes? Delete profile and start over**. Erases that profile's data but lets you start a fresh profile.

### "Cannot find module @prisma/client"

```bash
npx prisma generate
```

### Model download keeps failing

Pick a smaller model from [Section 2](#2-system-requirements), then update `OLLAMA_MODEL` in `.env`. Or set `USE_MOCK_AI="true"` to skip Ollama entirely.

### App won't start after I edited .env

Make sure `SESSION_SECRET` is at least 32 characters. Regenerate one:

```bash
# Mac/Linux
openssl rand -hex 48

# Windows PowerShell
$bytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString('x2') })
```

### I want to start from a clean slate

```bash
rm -f prisma/dev.db .env
# Then re-run the launcher
```

Wipes everything: profiles, data, password hashes, recovery codes. Re-run setup in the browser.

### macOS won't open the launcher ("unidentified developer")

Right-click `launch-mac.command` → **Open** → confirm. One-time only.

### Windows SmartScreen blocks the .bat

"Windows protected your PC" → **More info → Run anyway**.

### Coach replies are slow

Pick a smaller model — see the speed column in the [model comparison table](#recommended-with-a-local-llm-via-ollama). `llama3.2:3b` is the default sweet spot; `gemma2:2b` is faster; `qwen2.5:0.5b` is instant for simple questions.

---

## 14. Roadmap

Open to PRs on any of these.

- [ ] Restore from JSON backup via UI
- [ ] Multi-currency conversion for portfolios (right now each entry has its own currency, but no FX conversion)
- [ ] Encrypted SQLite via SQLCipher (true at-rest protection beyond OS disk encryption)
- [ ] CSV import: smart column mapping memory per institution
- [ ] Recurring transaction auto-creation (set up once, app inserts on schedule)
- [ ] Mobile-responsive companion view (currently desktop-first)
- [ ] Goals page (the model + API exist; UI is pending)
- [ ] Net worth history with snapshots (currently shows projection only)
- [ ] Tag analytics (right now tags are stored but not surfaced in charts)
- [ ] Plugin API for community bank-parsers

Got an idea not on this list? Open an issue.

---

## 15. Project structure

```
moneyos/
├── launch-mac.command       ← one-click launcher (macOS)
├── launch-windows.bat       ← one-click launcher (Windows)
├── launch-linux.sh          ← one-click launcher (Linux)
├── INSTALL.md               ← per-OS install walkthrough + troubleshooting
├── README.md                ← this file
├── LICENSE                  ← MIT
├── .env.example             ← env template (SESSION_SECRET placeholder)
├── package.json
├── prisma/
│   ├── schema.prisma        ← DB schema (UserProfile, Transaction, Account, ...)
│   └── seed.ts              ← seeds default categories only
├── app/
│   ├── page.tsx             ← landing
│   ├── setup/               ← password creation + recovery codes
│   ├── unlock/              ← lock screen
│   ├── forgot/              ← forgot password flow
│   ├── onboarding/          ← personalization wizard
│   ├── dashboard/           ← command center
│   ├── register/            ← daily transaction register
│   ├── imports/             ← CSV/XLSX import
│   ├── accounts/ assets/ liabilities/ investments/  ← money tracking
│   ├── subscriptions/       ← subs + bills
│   ├── coach/               ← AI chat
│   ├── analytics/ predictions/ reports/             ← intelligence
│   ├── settings/ profiles/                          ← system
│   └── api/                 ← all REST endpoints (30+)
├── components/              ← UI building blocks
│   ├── ui/                  ← shadcn primitives
│   ├── sidebar.tsx, topbar.tsx, app-shell.tsx       ← shell
│   ├── quick-add-dialog.tsx                         ← Cmd+K transaction parser
│   ├── password-input.tsx, password-strength.tsx
│   ├── recovery-codes-display.tsx
│   ├── more-details.tsx                             ← progressive disclosure
│   ├── stat-card.tsx, charts.tsx, empty-state.tsx
└── lib/
    ├── auth.ts              ← bcrypt + sessions + recovery codes
    ├── password-strength.ts ← complexity rules + entropy
    ├── db.ts                ← Prisma client
    ├── finance-metrics.ts   ← deterministic math
    ├── forecasting.ts       ← linear regression, amortization
    ├── tx-parser.ts         ← natural-language transaction parser
    ├── categorization.ts    ← rule-based + AI categorization
    ├── ai.ts                ← unified AI gateway (Ollama + Mock fallback)
    ├── ollama.ts, mock-ai.ts, prompts.ts
    ├── import-parser.ts     ← CSV/XLSX parsing + dup detection
    ├── report-export.ts     ← CSV/XLSX/HTML builders
    └── report-builders.ts   ← per-report data assembly
```

---

## 16. License & disclaimer

**License:** [MIT](LICENSE) — free to use, modify, fork, sell.

**Disclaimer:** MoneyOS Local is a personal finance tracking tool. It is **not financial advice**. The AI Coach is not a certified financial advisor. Numbers shown are estimates from the data you provide. Always consult a qualified professional before making decisions about debt repayment, investments, insurance, taxes, or estate planning.

---

<div align="center">

### If you find this useful, star the repo — it helps others discover it.

**Built for people who'd rather not share their finances with a stranger's server.**

</div>
