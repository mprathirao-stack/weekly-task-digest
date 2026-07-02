#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MARKER="# butler-weekly-summary"
CRON_LINE="0 18 * * 0 $PROJECT_ROOT/scripts/run-weekly-summary.sh >> $PROJECT_ROOT/logs/weekly-summary.log 2>&1 $MARKER"

mkdir -p "$PROJECT_ROOT/logs"
chmod +x "$PROJECT_ROOT/scripts/run-weekly-summary.sh"

existing_crontab="$(crontab -l 2>/dev/null || true)"

if echo "$existing_crontab" | grep -qF "$MARKER"; then
  echo "Butler cron entry already installed, skipping."
else
  { echo "$existing_crontab"; echo "$CRON_LINE"; } | grep -v '^$' | crontab -
  echo "Installed Butler cron entry: runs every Sunday 18:00."
fi

crontab -l
