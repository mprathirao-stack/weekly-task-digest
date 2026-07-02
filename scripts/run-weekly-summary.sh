#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if command -v bun >/dev/null 2>&1; then
  BUN_BIN="$(command -v bun)"
else
  BUN_BIN="$HOME/.bun/bin/bun"
fi

cd "$PROJECT_ROOT"
exec "$BUN_BIN" run server/src/scripts/sendWeeklySummary.ts
