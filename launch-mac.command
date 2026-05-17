#!/bin/bash
# MoneyOS Local — one-click launcher for macOS
#
# Double-click this file in Finder. On first run, macOS may say it's from an
# "unidentified developer" — right-click → Open to allow it once. Subsequent
# runs are seamless.
#
# What this does:
#   1. Installs Homebrew if missing                    (skipped if you have it)
#   2. Installs Node.js + Ollama via Homebrew          (skipped if you have them)
#   3. Starts Ollama as a background service           (auto-runs on every login)
#   4. Downloads the default LLM model llama3.2:3b     (~2 GB, one-time)
#   5. Installs npm dependencies                       (skipped if up-to-date)
#   6. Sets up the local SQLite database               (skipped if exists)
#   7. Launches MoneyOS at http://localhost:3000       (opens your browser)

set -e

# Always operate from the directory where this script lives.
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# ---- helpers ----------------------------------------------------------------
BLUE="\033[34m"
GREEN="\033[32m"
YELLOW="\033[33m"
RED="\033[31m"
DIM="\033[2m"
BOLD="\033[1m"
RESET="\033[0m"

say()  { printf "${BLUE}▸${RESET} %s\n" "$*"; }
ok()   { printf "${GREEN}✓${RESET} %s\n" "$*"; }
warn() { printf "${YELLOW}!${RESET} %s\n" "$*"; }
err()  { printf "${RED}✗${RESET} %s\n" "$*"; }

# Only clear if running in an interactive terminal; ignore failures otherwise.
if [ -t 1 ]; then clear 2>/dev/null || printf '\033[2J\033[H'; fi

cat <<'BANNER'

   ┌─────────────────────────────────────────┐
   │                                         │
   │     MoneyOS Local — macOS launcher      │
   │     Private. Offline. On your laptop.   │
   │                                         │
   └─────────────────────────────────────────┘

BANNER

# ---- 1. Homebrew ------------------------------------------------------------
if ! command -v brew >/dev/null 2>&1; then
  say "Homebrew not found. Installing (you may be asked for your password)..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  # Add brew to PATH for current session (Apple Silicon vs Intel)
  if [ -x "/opt/homebrew/bin/brew" ]; then eval "$(/opt/homebrew/bin/brew shellenv)"; fi
  if [ -x "/usr/local/bin/brew" ]; then eval "$(/usr/local/bin/brew shellenv)"; fi
fi
ok "Homebrew $(brew --version | head -1 | awk '{print $2}')"

# ---- 2. Node.js -------------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  say "Node.js not found. Installing..."
  brew install node
fi
NODE_MAJOR=$(node --version | sed -E 's/^v([0-9]+)\..*/\1/')
if [ "${NODE_MAJOR:-0}" -lt 18 ]; then
  warn "Node $(node --version) is too old (Next.js needs ≥18). Upgrading..."
  brew upgrade node
fi
ok "Node $(node --version)"

# ---- 3. Ollama --------------------------------------------------------------
if ! command -v ollama >/dev/null 2>&1; then
  say "Ollama not found. Installing..."
  brew install ollama
fi
ok "Ollama installed at $(which ollama)"

# Make sure the service is running and auto-starts on login.
if ! brew services list 2>/dev/null | grep -q "ollama *started"; then
  say "Starting Ollama as a background service (auto-starts on login)..."
  brew services start ollama >/dev/null
fi
sleep 2
if curl -s --max-time 2 http://localhost:11434/api/tags >/dev/null 2>&1; then
  ok "Ollama responding on http://localhost:11434"
else
  warn "Ollama service is registered but not responding yet. Continuing — the app will fall back to Mock AI if needed."
fi

# ---- 4. Default model -------------------------------------------------------
DEFAULT_MODEL="${OLLAMA_MODEL:-llama3.2:3b}"
if ollama list 2>/dev/null | awk '{print $1}' | grep -q "^${DEFAULT_MODEL}$"; then
  ok "Model ${DEFAULT_MODEL} already downloaded"
else
  FREE_GB=$(df -g . | tail -1 | awk '{print $4}')
  if [ "${FREE_GB:-0}" -lt 3 ]; then
    warn "Only ${FREE_GB}GB free. Skipping ${DEFAULT_MODEL} (~2GB) download. App will use Mock AI."
    warn "To pull later: free ~3GB then run  →  ollama pull ${DEFAULT_MODEL}"
  else
    say "Pulling ${DEFAULT_MODEL} (~2 GB, one-time download)..."
    ollama pull "${DEFAULT_MODEL}"
    ok "Model ready"
  fi
fi

# ---- 5. .env ----------------------------------------------------------------
if [ ! -f .env ]; then
  say "Creating .env from template..."
  cp .env.example .env
  SECRET=$(openssl rand -hex 48)
  # macOS sed needs the empty '' after -i
  sed -i '' "s|change-me-to-a-long-random-string-please|${SECRET}|" .env
  sed -i '' "s|^OLLAMA_MODEL=.*|OLLAMA_MODEL=\"${DEFAULT_MODEL}\"|" .env
  ok ".env created with a fresh SESSION_SECRET"
else
  ok ".env already exists (kept as-is)"
fi

# ---- 6. npm dependencies ----------------------------------------------------
if [ ! -d node_modules ]; then
  say "Installing npm dependencies (one-time, ~30-60s)..."
  npm install --no-audit --no-fund
else
  say "Refreshing npm dependencies if needed..."
  npm install --no-audit --no-fund --prefer-offline
fi
ok "Dependencies ready"

# ---- 7. Database ------------------------------------------------------------
if [ ! -f prisma/dev.db ]; then
  say "Creating local SQLite database..."
  npx prisma db push --skip-generate
  npm run db:seed
  ok "Database initialised"
else
  ok "Database already exists"
fi

# ---- 8. Launch --------------------------------------------------------------
echo
printf "${BOLD}${GREEN}MoneyOS Local is starting...${RESET}\n"
echo
printf "${DIM}Open this URL if your browser doesn't pop up automatically:${RESET}\n"
printf "${BOLD}  http://localhost:3000${RESET}\n"
echo
printf "${DIM}Press Ctrl+C in this Terminal window to stop the app.${RESET}\n"
echo

# Open the browser after a short delay (parallel with the dev server starting).
( sleep 4 && open "http://localhost:3000" ) &

# Foreground the dev server so the user can see logs and Ctrl+C to stop.
npm run dev
