#!/usr/bin/env bash
#
# scripts/install.sh — automated bare-metal installer for Pdf-Tools-Pro.
#
# What it does (single command):
#   1. Installs OS deps: Node 20, MariaDB, Redis, qpdf, LibreOffice,
#      Chromium, poppler, tesseract, fonts.
#   2. Bootstraps .env NON-INTERACTIVELY (reads values from the environment
#      or an existing .env; generates BETTER_AUTH_SECRET; sets Puppeteer to the
#      system Chromium). Creates the MySQL database + user.
#   3. npm ci (also runs `prisma generate` via postinstall).
#   4. Pushes the Prisma schema and seeds defaults.
#   5. Builds the production bundle.
#   6. Starts the app as a systemd service (or prints the start command).
#
# Provide secrets/settings via environment variables (or a pre-existing .env):
#   DATABASE_URL="mysql://pdfuser:pdfpassword@localhost:3306/pdf_tools" \
#   GROQ_API_KEY="..." SONICPESA_API_KEY="..." SONICPESA_WEBHOOK_SECRET="..." \
#   NEXT_PUBLIC_APP_URL="https://pdf-tools.example.com" \
#   sudo ./scripts/install.sh
#
# Options:
#   --no-start   build only, do not start the service
#   --skip-os    skip OS package installation (deps already present)
#   --skip-db    skip MySQL database/user creation
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

START=1
SKIP_OS=0
SKIP_DB=0
for arg in "$@"; do
  case "$arg" in
    --no-start) START=0 ;;
    --skip-os)  SKIP_OS=1 ;;
    --skip-db)  SKIP_DB=1 ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

if [ "$(id -u)" -ne 0 ]; then
  echo "This script must be run as root (use sudo)." >&2
  exit 1
fi

echo "==> Project root: $PROJECT_ROOT"

# Detect the system Chromium binary (used by Puppeteer).
CHROMIUM_BIN="$(command -v chromium-browser || command -v chromium || echo /usr/bin/chromium-browser)"
export PUPPETEER_SKIP_DOWNLOAD=true
export PUPPETEER_EXECUTABLE_PATH="$CHROMIUM_BIN"

# ---- 1. OS dependencies ----
if [ "$SKIP_OS" -eq 0 ]; then
  echo "==> Installing OS dependencies (Node 20, MariaDB, Redis, native tools)…"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y curl ca-certificates gnupg
  # Node.js 20 (skip if already >= 20)
  if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  fi
  apt-get install -y nodejs
  # DB + cache
  apt-get install -y mariadb-server redis-server
  # Native document tools
  apt-get install -y \
    qpdf libreoffice-writer libreoffice-calc libreoffice-impress \
    chromium libnss3 libgbm1 poppler-utils \
    tesseract-ocr tesseract-ocr-eng fonts-liberation fonts-dejavu
  systemctl enable --now mariadb redis-server || true
  echo "==> OS dependencies installed."
else
  echo "==> Skipping OS dependencies (--skip-os)."
fi

# ---- 2. Bootstrap .env (non-interactive) + create database ----
echo "==> Bootstrapping .env and creating the database…"
cat > /tmp/_install_bootstrap.js <<'NODEEOF'
const fs = require('fs');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const root = process.env.PROJECT_ROOT;
const EX = root + '/.env.example';
const ENV = root + '/.env';
function parse(s) {
  const m = {};
  for (const l of String(s).split('\n')) {
    const t = l.trim();
    if (!t || t[0] === '#') continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    let k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === "'" && v[v.length - 1] === "'")) v = v.slice(1, -1);
    m[k] = v;
  }
  return m;
}
const exMap = parse(fs.readFileSync(EX, 'utf8'));
const envMap = fs.existsSync(ENV) ? parse(fs.readFileSync(ENV, 'utf8')) : {};
const out = Object.assign({}, exMap, envMap);
for (const k of ['DATABASE_URL', 'SONICPESA_API_KEY', 'SONICPESA_WEBHOOK_SECRET', 'GROQ_API_KEY', 'NEXT_PUBLIC_APP_URL']) {
  if (process.env[k]) out[k] = process.env[k];
}
if (!out.BETTER_AUTH_SECRET) out.BETTER_AUTH_SECRET = crypto.randomBytes(32).toString('base64url');
if (out.NEXT_PUBLIC_APP_URL) { out.APP_URL = out.NEXT_PUBLIC_APP_URL; out.BETTER_AUTH_URL = out.NEXT_PUBLIC_APP_URL; }
if (!out.PUPPETEER_SKIP_DOWNLOAD) out.PUPPETEER_SKIP_DOWNLOAD = 'true';
if (!out.PUPPETEER_EXECUTABLE_PATH) out.PUPPETEER_EXECUTABLE_PATH = process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium-browser';
const lines = [];
for (const [k, v] of Object.entries(out)) lines.push(k + '=' + v);
fs.writeFileSync(ENV, lines.join('\n') + '\n');
console.log('Wrote .env with ' + Object.keys(out).length + ' keys.');

if (process.env.SKIP_DB !== '1' && out.DATABASE_URL) {
  const m = out.DATABASE_URL.match(/^mysql:\/\/([^:]+):([^@]*)@([^/:]+):?(\d*)\/(.+)$/);
  if (m) {
    const user = m[1];
    const pass = m[2].replace(/'/g, "''");
    const db = m[5].split('?')[0];
    const sql =
      "CREATE DATABASE IF NOT EXISTS `" + db + "`; " +
      "CREATE USER IF NOT EXISTS '" + user + "'@'localhost' IDENTIFIED BY '" + pass + "'; " +
      "GRANT ALL PRIVILEGES ON `" + db + "`.* TO '" + user + "'@'localhost'; FLUSH PRIVILEGES;";
    try {
      execFileSync('mysql', ['-e', sql], { stdio: 'inherit' });
      console.log('Database ensured: ' + db);
    } catch (e) {
      console.warn('Database creation failed (create it manually): ' + e.message);
    }
  } else {
    console.warn('Could not parse DATABASE_URL; skipping DB creation.');
  }
}
NODEEOF
PROJECT_ROOT="$PROJECT_ROOT" SKIP_DB="$SKIP_DB" node /tmp/_install_bootstrap.js
rm -f /tmp/_install_bootstrap.js

# ---- 3. npm install (generates Prisma client via postinstall) ----
echo "==> Installing npm dependencies (PUPPETEER_SKIP_DOWNLOAD=true)…"
npm ci

# ---- 4. Database schema + seed ----
echo "==> Pushing Prisma schema and seeding defaults…"
npm run db:push
npm run db:seed || echo "Seed step finished (non-fatal if already present)."

# ---- 5. Build ----
echo "==> Building the production bundle…"
NODE_ENV=production npm run build

# ---- 6. Start (systemd if available) ----
if [ "$START" -eq 1 ]; then
  if command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ]; then
    echo "==> Installing systemd service and starting…"
    cat > /etc/systemd/system/pdf-tools.service <<UNITEOF
[Unit]
Description=Pdf-Tools-Pro
After=network.target mariadb.service redis-server.service

[Service]
WorkingDirectory=$PROJECT_ROOT
Environment=NODE_ENV=production
Environment=PUPPETEER_SKIP_DOWNLOAD=true
Environment=PUPPETEER_EXECUTABLE_PATH=$CHROMIUM_BIN
ExecStart=/usr/bin/npm run start
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNITEOF
    systemctl daemon-reload
    systemctl enable --now pdf-tools
    echo "==> Started. Check: systemctl status pdf-tools"
  else
    echo "==> systemd not available — start manually:"
    echo "   NODE_ENV=production PUPPETEER_SKIP_DOWNLOAD=true PUPPETEER_EXECUTABLE_PATH=$CHROMIUM_BIN npm run start"
  fi
else
  echo "==> Build complete (--no-start). Start with: NODE_ENV=production npm run start"
fi

echo "==> Done."
