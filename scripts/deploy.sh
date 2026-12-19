#!/usr/bin/env bash
# Blue-green deploy for zevpdf.com (single server, zero downtime).
#
#   scripts/deploy.sh            build a new release, smoke-test it, switch nginx
#   scripts/deploy.sh rollback   switch back to the previous release
#
# How it works:
#   1. copies the current working tree into /www/wwwroot/zevpdf-releases/<timestamp>
#      (shares node_modules, .env and public/uploads with the live dir)
#   2. runs `next build` there — the live process on the active port is untouched
#   3. starts the new build on the idle port (3001 <-> 3005) with pm2
#   4. smoke-tests key routes on the new port (all must return 200)
#   5. flips the nginx `upstream zevpdf_app` + `nginx -s reload` (graceful, ~0s downtime)
#   6. keeps the previous release (and stopped pm2 app) for instant rollback
#
# If the build or a smoke test fails, the live site is never touched.

set -euo pipefail

BASE=/www/wwwroot/zevpdf.com
RELEASES=/www/wwwroot/zevpdf-releases
STATE="$RELEASES/.state"
NGINX_CONF=/www/server/panel/vhost/nginx/zevpdf.com.conf
PORT_A=3001
PORT_B=3005
export PATH=/root/.local/share/fnm/aliases/default/bin:$PATH
export NEXT_TELEMETRY_DISABLED=1
export NODE_ENV=production

mkdir -p "$RELEASES"

log() { echo "[deploy $(date -u +%H:%M:%S)] $*"; }

app_for_port() {
  case "$1" in
    3001) echo "zevpdf" ;;
    3005) echo "zevpdf-b" ;;
    *) echo "zevpdf-$1" ;;
  esac
}

switch_nginx() {
  local from="$1" to="$2"
  cp -a "$NGINX_CONF" "$NGINX_CONF.bak.$(date +%s)"
  sed -i -E "s/^(    server 127\.0\.0\.1:)${from};/\1${to};/" "$NGINX_CONF"
  if ! grep -q "server 127.0.0.1:${to};" "$NGINX_CONF"; then
    log "ERROR: failed to update nginx upstream to ${to}"
    return 1
  fi
  nginx -t
  nginx -s reload
}

# ── load state ──────────────────────────────────────────────────────────────
if [ -f "$STATE" ]; then
  # shellcheck disable=SC1090
  . "$STATE"
else
  ACTIVE_PORT=$PORT_A
  ACTIVE_APP=zevpdf
  ACTIVE_RELEASE=$BASE
  PREVIOUS_PORT=""
  PREVIOUS_APP=""
  PREVIOUS_RELEASE=""
fi

# nginx is the source of truth for the active port
NGINX_PORT=$(grep -A2 'upstream zevpdf_app' "$NGINX_CONF" | grep -oE '127\.0\.0\.1:[0-9]+' | head -1 | cut -d: -f2 || true)
if [ -n "${NGINX_PORT:-}" ]; then
  ACTIVE_PORT="$NGINX_PORT"
  ACTIVE_APP=$(app_for_port "$ACTIVE_PORT")
fi

# ── rollback ────────────────────────────────────────────────────────────────
if [ "${1:-}" = "rollback" ]; then
  if [ -z "${PREVIOUS_PORT:-}" ] || [ -z "${PREVIOUS_APP:-}" ]; then
    log "no previous release to roll back to"; exit 1
  fi
  log "rolling back ${ACTIVE_PORT} -> ${PREVIOUS_PORT} (${PREVIOUS_RELEASE})"
  if ! pm2 describe "$PREVIOUS_APP" >/dev/null 2>&1; then
    log "previous pm2 app ${PREVIOUS_APP} is missing; cannot roll back"; exit 1
  fi
  # start only if it is not already online (pm2 start on a running app restarts it)
  PPID_VAL=$(pm2 pid "$PREVIOUS_APP" 2>/dev/null | tr -d '[:space:]' || true)
  if [ -z "${PPID_VAL:-}" ] || [ "$PPID_VAL" = "0" ]; then
    pm2 start "$PREVIOUS_APP" >/dev/null 2>&1 || true
  fi
  # wait for the app to answer
  for i in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${PREVIOUS_PORT}/" || true)
    [ "$code" = "200" ] && break
    sleep 1
  done
  switch_nginx "$ACTIVE_PORT" "$PREVIOUS_PORT"
  cat > "$STATE" <<EOF
ACTIVE_PORT='$PREVIOUS_PORT'
ACTIVE_APP='$PREVIOUS_APP'
ACTIVE_RELEASE='$PREVIOUS_RELEASE'
PREVIOUS_PORT='$ACTIVE_PORT'
PREVIOUS_APP='$ACTIVE_APP'
PREVIOUS_RELEASE='$ACTIVE_RELEASE'
EOF
  # stop the now-inactive app to free memory (kept for re-rollback)
  if pm2 describe "$ACTIVE_APP" >/dev/null 2>&1; then
    pm2 stop "$ACTIVE_APP" >/dev/null 2>&1 || true
  fi
  pm2 save >/dev/null 2>&1 || true
  log "rolled back to ${PREVIOUS_RELEASE}"
  exit 0
fi

# ── deploy ──────────────────────────────────────────────────────────────────
if [ "$ACTIVE_PORT" = "$PORT_A" ]; then
  TARGET_PORT=$PORT_B
else
  TARGET_PORT=$PORT_A
fi
TARGET_APP=$(app_for_port "$TARGET_PORT")
OLD_APP=$(app_for_port "$ACTIVE_PORT")
OLD_RELEASE="$ACTIVE_RELEASE"

log "active=${ACTIVE_PORT} (${ACTIVE_RELEASE})  ->  target=${TARGET_PORT}"

RELEASE="$RELEASES/$(date -u +%Y%m%d-%H%M%S)"
mkdir -p "$RELEASE"

log "copying code -> $RELEASE"
rsync -a \
  --exclude '.next' --exclude 'node_modules' --exclude '.git' \
  --exclude 'public/uploads' --exclude '.env' --exclude '*.log' --exclude 'tsconfig.tsbuildinfo' \
  "$BASE"/ "$RELEASE"/
# Hardlink node_modules (no extra disk; Turbopack needs a real dir inside the workspace, a symlink fails)
cp -al "$BASE/node_modules" "$RELEASE/node_modules" 2>/dev/null || cp -a "$BASE/node_modules" "$RELEASE/node_modules"
ln -s "$BASE/.env" "$RELEASE/.env"

log "building (live stays up on ${ACTIVE_PORT})"
if ! (cd "$RELEASE" && NODE_OPTIONS="--max-old-space-size=2048" npm run build > "$RELEASE/build.log" 2>&1); then
  log "BUILD FAILED — live untouched. Last lines:"
  tail -25 "$RELEASE/build.log"
  rm -rf "$RELEASE"
  exit 1
fi
log "build ok"
# link shared uploads AFTER the build (Turbopack refuses symlinked dirs during build)
if [ -d "$BASE/public/uploads" ] && [ ! -e "$RELEASE/public/uploads" ]; then
  ln -s "$BASE/public/uploads" "$RELEASE/public/uploads"
fi

# stop/delete any stale app on the target port
pm2 delete "$TARGET_APP" >/dev/null 2>&1 || true

log "starting ${TARGET_APP} on :${TARGET_PORT}"
pm2 start "$RELEASE/node_modules/next/dist/bin/next" \
  --name "$TARGET_APP" --cwd "$RELEASE" \
  --max-memory-restart 900M \
  -- start -p "$TARGET_PORT" >/dev/null
pm2 save >/dev/null 2>&1 || true

READY=0
for i in $(seq 1 45); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${TARGET_PORT}/" || true)
  if [ "$code" = "200" ]; then READY=1; break; fi
  sleep 1
done
if [ "$READY" != "1" ]; then
  log "new app did not become ready — aborting, live untouched"
  pm2 delete "$TARGET_APP" >/dev/null 2>&1 || true
  rm -rf "$RELEASE"
  exit 1
fi

log "smoke testing on :${TARGET_PORT}"
FAIL=0
for path in / /schools /past-papers /notes /learn /sw/schools /schools/school/arusha-modern-primary-school /sitemap.xml; do
  code=$(curl -s -o /tmp/bg_smoke_body -w '%{http_code}' --max-time 30 "http://127.0.0.1:${TARGET_PORT}${path}" || true)
  body_ok=1
  if [ "$path" = "/sitemap.xml" ]; then
    head -c 200 /tmp/bg_smoke_body | grep -q '<urlset' || body_ok=0
  else
    grep -qi 'zevpdf' /tmp/bg_smoke_body || body_ok=0
  fi
  if [ "$code" != "200" ] || [ "$body_ok" != "1" ]; then
    log "  FAIL ${path} (http ${code})"
    FAIL=1
  else
    log "  ok   ${path}"
  fi
done
rm -f /tmp/bg_smoke_body

if [ "$FAIL" != "0" ]; then
  log "SMOKE TEST FAILED — aborting, live untouched"
  pm2 delete "$TARGET_APP" >/dev/null 2>&1 || true
  rm -rf "$RELEASE"
  exit 1
fi

log "switching nginx upstream ${ACTIVE_PORT} -> ${TARGET_PORT}"
switch_nginx "$ACTIVE_PORT" "$TARGET_PORT"

# keep the old app stopped for instant rollback
if pm2 describe "$OLD_APP" >/dev/null 2>&1; then
  pm2 stop "$OLD_APP" >/dev/null 2>&1 || true
fi
pm2 save >/dev/null 2>&1 || true

cat > "$STATE" <<EOF
ACTIVE_PORT='$TARGET_PORT'
ACTIVE_APP='$TARGET_APP'
ACTIVE_RELEASE='$RELEASE'
PREVIOUS_PORT='$ACTIVE_PORT'
PREVIOUS_APP='$OLD_APP'
PREVIOUS_RELEASE='$OLD_RELEASE'
EOF

# prune old releases (keep active + previous only)
for d in "$RELEASES"/*/; do
  d="${d%/}"
  [ "$d" = "$RELEASE" ] && continue
  [ "$d" = "$OLD_RELEASE" ] && continue
  [ "$d" = "$BASE" ] && continue
  rm -rf "$d"
done

log "DONE — live is now :${TARGET_PORT} from ${RELEASE} (rollback: scripts/deploy.sh rollback)"
