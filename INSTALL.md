# Installing MoneyOS Local

Three one-click launchers ship in this folder — pick the one for your operating system. They install Node.js, Ollama, the LLM model, all npm dependencies, and set up the local database for you.

| OS | File to run | How |
|---|---|---|
| macOS 11+ | `launch-mac.command` | Double-click in Finder |
| Windows 10 / 11 | `launch-windows.bat` | Double-click in Explorer |
| Linux (Debian/Ubuntu/Fedora/Arch) | `launch-linux.sh` | `bash launch-linux.sh` |

Each launcher is idempotent — running it again after the first time skips everything that's already installed and just starts the app in a few seconds.

---

## What the launcher actually does

| Step | Time on first run | Time on subsequent runs |
|---|---|---|
| Install Homebrew / use winget / use apt-dnf-pacman | 0-3 min | skipped |
| Install Node.js (≥18) | 30-60 s | skipped |
| Install Ollama | 20-40 s | skipped |
| Register Ollama as auto-start service | < 1 s | skipped |
| Download `llama3.2:3b` model (~2 GB) | 2-5 min (depends on connection) | skipped |
| Generate a fresh `SESSION_SECRET` and write `.env` | < 1 s | skipped |
| `npm install` | 30-60 s | < 5 s (offline cache) |
| `prisma db push` + seed default categories | 2 s | skipped |
| Start the dev server and open browser | 3 s | 3 s |

**Total first-run time:** about 5-8 minutes including the model download.
**Total subsequent-run time:** about 5-10 seconds.

When everything finishes, your default browser opens at **http://localhost:3000** and you go through a one-time setup wizard to create your password and recovery codes.

---

## macOS — step by step

### 1. Make sure the launcher is executable

If you cloned the repo from git, this is already done. If you downloaded a ZIP, run this once in Terminal:

```bash
chmod +x launch-mac.command
```

### 2. Double-click `launch-mac.command`

A Terminal window pops up and shows what's happening.

### 3. First-launch security prompt

macOS Gatekeeper may say _"launch-mac.command can't be opened because Apple cannot check it for malicious software"_. This is expected — the launcher is just a shell script we wrote ourselves and isn't signed by Apple.

Two ways to allow it:

**Easy way:** Right-click the file → **Open** → confirm in the dialog. macOS will remember the decision.

**Or via Terminal:**

```bash
xattr -d com.apple.quarantine launch-mac.command
```

Then double-click normally.

### 4. Allow the install (one-time)

Homebrew installation will ask for your macOS password (it needs sudo to set up `/opt/homebrew`). Type it in.

If Homebrew is already installed, you skip this entirely.

### 5. Use the app

When you see `Starting MoneyOS Local at http://localhost:3000`, your browser opens automatically. If not, open it yourself.

To stop the app: press **Ctrl+C** in the Terminal window.

---

## Windows 10 / 11 — step by step

### 1. Double-click `launch-windows.bat`

A black `cmd` window opens.

### 2. SmartScreen warning (first run only)

Windows Defender SmartScreen may say _"Windows protected your PC"_. Click **More info → Run anyway**. SmartScreen flags any unsigned `.bat` until enough people run it.

### 3. UAC prompts

`winget` may show a User Account Control prompt when installing Node.js and Ollama. Click **Yes** for each.

### 4. If `winget` is missing

`winget` is built into Windows 11 and Windows 10 (1709 and newer with App Installer). If the launcher reports `winget not detected`, you have two options:

- **Easier:** install **App Installer** from the Microsoft Store, then re-run the launcher.
- **Manual:** install [Node.js LTS](https://nodejs.org/en/download) and [Ollama for Windows](https://ollama.com/download/windows), then re-run the launcher (it will see them and skip ahead).

### 5. Use the app

Your default browser opens at `http://localhost:3000`. To stop, close the `cmd` window or press Ctrl+C.

---

## Linux — step by step

### 1. Open a terminal in the folder where this README lives, then:

```bash
chmod +x launch-linux.sh
./launch-linux.sh
```

The script auto-detects `apt`, `dnf`, or `pacman` and installs Node and Ollama accordingly. You'll be prompted for your sudo password.

### 2. Use the app

When it says `MoneyOS Local is starting at http://localhost:3000`, open your browser there. Ctrl+C in the terminal stops the app.

---

## After the launcher finishes — first-time setup in the browser

You'll see a 5-step setup wizard:

1. **Welcome** screen explaining the privacy model
2. **About you** — your name, currency, country
3. **Create a password** — minimum 12 characters with a live strength meter
4. **Recovery codes** — 10 codes shown *once*. **Save them now** with the Copy / Download / Print buttons. If you lose your password and don't have these, the only way back in is to delete the profile and lose its data.
5. **Done** — proceed to onboarding (income, goals, AI tone) → dashboard

On the empty dashboard you can click **"Load demo data"** to populate ~200 transactions across accounts, assets, debts, investments, subscriptions, and goals — useful for evaluation.

---

## Troubleshooting

### "Port 3000 is already in use"

Another process is using port 3000. Either:

```bash
# macOS / Linux — find and kill it
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

…or change the port:

```bash
PORT=3001 npm run dev
```

### "Homebrew installation hangs on password prompt"

Some terminals (especially when launched via double-click) don't let you type a password into the brew installer. Open Terminal manually, navigate to the folder (`cd /path/to/moneyos`), and run `bash launch-mac.command`.

### Ollama installed but "Mock AI" still shown in the topbar

The Ollama service may not be running. Check:

```bash
# macOS
brew services list | grep ollama          # should say "started"
brew services restart ollama

# Windows — Ollama on Windows runs as a tray app
# Quit and reopen "Ollama" from the Start menu

# Linux
systemctl status ollama
sudo systemctl restart ollama
```

Or hit the API directly: `curl http://localhost:11434/api/tags`. A 200 with JSON means Ollama's alive.

### "Cannot find module @prisma/client" after the launcher finished

Rare race condition where the postinstall didn't generate the Prisma client. Run:

```bash
npx prisma generate
```

### Model download keeps failing

If `ollama pull` times out repeatedly:

```bash
# Pick a smaller model
ollama pull qwen2.5:3b      # ~1.9 GB
ollama pull gemma2:2b       # ~1.6 GB

# Then edit .env in this folder to use it:
OLLAMA_MODEL="qwen2.5:3b"
```

Or skip Ollama entirely — set `USE_MOCK_AI="true"` in `.env`. The app works fully with the deterministic built-in fallback.

### Want to start over

Wipe the database (loses all data) and delete the env:

```bash
rm prisma/dev.db .env
```

…then re-run the launcher. You'll go through setup again.

### Forgot your password and have no recovery codes

There's no backdoor — this is by design. From the lock screen → **Forgot password** → **No codes? Delete profile and start over**. Note: this erases all data for that profile.

---

## Stopping the app

- **All platforms:** press **Ctrl+C** in the terminal/cmd window
- The app does not run as a background service — closing the window stops it
- Ollama (if installed) keeps running in the background. To stop Ollama:
  - macOS: `brew services stop ollama`
  - Windows: quit "Ollama" from the system tray
  - Linux: `sudo systemctl stop ollama`

---

## Uninstall

The launcher doesn't install MoneyOS anywhere outside this folder — just delete the folder.

To also remove Ollama and the model:

```bash
# macOS
brew services stop ollama
brew uninstall ollama
rm -rf ~/.ollama

# Windows
winget uninstall Ollama.Ollama

# Linux
sudo systemctl stop ollama
sudo rm /usr/local/bin/ollama
rm -rf ~/.ollama
```

Node.js can stay — many other apps use it.

---

## Running without the launcher (advanced)

If you'd rather drive things manually:

```bash
# Install dependencies once
npm install
cp .env.example .env
# Edit .env: set SESSION_SECRET to a long random string
npx prisma db push
npm run db:seed

# Run
npm run dev          # http://localhost:3000

# Optional: enable Ollama
ollama serve &
ollama pull llama3.2:3b
```

The launchers don't do anything you couldn't do by hand — they're just nine commands wrapped in a banner.
