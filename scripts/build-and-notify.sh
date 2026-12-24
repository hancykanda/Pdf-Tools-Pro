#!/usr/bin/env bash
# Production build (isolated dist, low priority) + ntfy on success.
# Usage: scripts/build-and-notify.sh [DIST_DIR] [LOG]
set -u
cd /www/wwwroot/zevpdf.com
DIST="${1:-.next-live-build}"
LOG="${2:-/tmp/build-notify.log}"
export PATH=/root/.local/share/fnm/aliases/default/bin:$PATH
export NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production NEXT_DIST_DIR="$DIST" NODE_OPTIONS='--max-old-space-size=3072'
rm -f "$DIST/lock"
START=$(date +%s)
nice -n 10 ionice -c 3 /usr/bin/time -f 'WALL %e s' npm run build > "$LOG" 2>&1
CODE=$?
END=$(date +%s)
if [ "$CODE" -eq 0 ]; then
  WALL=$(grep WALL "$LOG" | tail -1)
  curl -s -d "ZevPdf build succeeded (${WALL}, $((END-START))s wall). Dist: $DIST. Ready to deploy." \
    -H "Tags: white_check_mark" https://ntfy.sh/zev_root_vps6444384 >/dev/null
  echo "NTFY SENT (build ok)"
else
  curl -s -d "ZevPdf build FAILED (exit $CODE) — see $LOG" \
    -H "Tags: warning" https://ntfy.sh/zev_root_vps6444384 >/dev/null
  echo "build failed exit $CODE — ntfy sent"
fi
exit $CODE
