#!/bin/bash
# MoneyOS Local — one-click launcher for Linux (Debian/Ubuntu, Fedora, Arch)
#
# Usage:  bash launch-linux.sh   (or chmod +x then ./launch-linux.sh)
#
# What this does:
#   1. Installs Node.js (via NodeSource on Debian/Ubuntu, dnf on Fedora, pacman on Arch)
#   2. Installs Ollama via its official installer script
#   3. Starts Ollama service
#   4. Downloads llama3.2:3b model (~2 GB)
#   5. Installs npm dependencies
#   6. Sets up SQLite database
#   7. Launches the app at http://localhost:3000

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

BLUE="\033[34m"; GREEN="\033[32m"; YELLOW="\033[33m"; RED="\033[31m"
DIM="\033[2m"; BOLD="\033[1m"; RESET="\033[0m"
say()  { printf "${BLUE}▸${RESET} %s\n" "$*"; }
ok()   { printf "${GREEN}✓${RESET} %s\n" "$*"; }
warn() { printf "${YELLOW}!${RESET} %s\n" "$*"; }
err()  { printf "${RED}✗${RESET} %s\n" "$*"; }

if [ -t 1 ]; then clear 2>/dev/null || printf '\033[2J\033[H'; fi

cat <<'BANNER'

   ┌─────────────────────────────────────────┐
   │                                         │
   │     MoneyOS Local — Linux launcher      │
   │     Private. Offline. On your laptop.   │
   │                                         │
   └─────────────────────────────────────────┘

BANNER

# Detect package manager
if command -v apt-get >/dev/null 2>&1; then PM=apt
elif command -v dnf >/dev/null 2>&1; then PM=dnf
elif command -v pacman >/dev/null 2>&1; then PM=pacman
else err "Unsupported distro — please install Node 18+ and Ollama manually."; exit 1
fi

SUDO=""
if [ "$EUID" -ne 0 ]; then SUDO="sudo"; fi

# ---- 1. Node.js -------------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  say "Installing Node.js 20..."
  case "$PM" in
    apt)
      curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
      $SUDO apt-get install -y nodejs ;;
    dnf)
      $SUDO dnf install -y nodejs ;;
    pacman)
      $SUDO pacman -Sy --noconfirm nodejs npm ;;
  esac
fi
NODE_MAJOR=$(node --version | sed -E 's/^v([0-9]+)\..*/\1/')
if [ "${NODE_MAJOR:-0}" -lt 18 ]; then
  warn "Node $(node --version) is too old. Please upgrade to 18+."
  exit 1
fi
ok "Node $(node --version)"

# ---- 2. Ollama --------------------------------------------------------------
if ! command -v ollama >/dev/null 2>&1; then
  say "Installing Ollama via official installer..."
  curl -fsSL https://ollama.com/install.sh | sh
fi
ok "Ollama installed"

# ---- 3. Start Ollama (systemd if available, else background) -----------------
if command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files | grep -q ollama; then
  $SUDO systemctl enable --now ollama >/dev/null 2>&1 || true
else
  if ! curl -s --max-time 2 http://localhost:11434/api/tags >/dev/null 2>&1; then
    nohup ollama serve >/dev/null 2>&1 &
    sleep 3
  fi
fi
ok "Ollama service active"

# ---- 4. Model ---------------------------------------------------------------
DEFAULT_MODEL="${OLLAMA_MODEL:-llama3.2:3b}"
if ollama list 2>/dev/null | awk '{print $1}' | grep -q "^${DEFAULT_MODEL}$"; then
  ok "Model ${DEFAULT_MODEL} already downloaded"
else
  say "Pulling ${DEFAULT_MODEL} (~2 GB, one-time)..."
  ollama pull "${DEFAULT_MODEL}"
fi

# ---- 5. .env ----------------------------------------------------------------
if [ ! -f .env ]; then
  cp .env.example .env
  SECRET=$(openssl rand -hex 48 2>/dev/null || head -c 48 /dev/urandom | xxd -p -c 256)
  sed -i "s|change-me-to-a-long-random-string-please|${SECRET}|" .env
  sed -i "s|^OLLAMA_MODEL=.*|OLLAMA_MODEL=\"${DEFAULT_MODEL}\"|" .env
  ok ".env created with a fresh SESSION_SECRET"
fi

# ---- 6. npm install ---------------------------------------------------------
if [ ! -d node_modules ]; then
  say "Installing npm dependencies..."
  npm install --no-audit --no-fund
fi
ok "Dependencies ready"

# ---- 7. Database ------------------------------------------------------------
if [ ! -f prisma/dev.db ]; then
  say "Setting up local database..."
  npx prisma db push --skip-generate
  npm run db:seed
fi
ok "Database ready"

# ---- 8. Launch --------------------------------------------------------------
echo
printf "${BOLD}${GREEN}MoneyOS Local is starting at http://localhost:3000${RESET}\n"
echo
( sleep 4 && (xdg-open http://localhost:3000 >/dev/null 2>&1 || true) ) &
npm run dev
