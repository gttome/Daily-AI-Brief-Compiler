#!/usr/bin/env bash
set -euo pipefail
dir="run/shadow-runs/$TARGET_DATE"
node scripts/check-practice-handoff.mjs "$dir/edition-bundle.json" "$dir/editorial/in-practice.json"
timeout 65m bash edition-audio/build.sh
jq -e --arg d "$TARGET_DATE" '.date==$d and (.podcasts|length)==6 and (.in_practice|length)==6 and .versions==["short","full"]' "$BRIEF_STAGE_DIR/briefs/$TARGET_DATE/audio/readiness.json"
if [[ "$TARGET_DATE" > "2026-12-13" ]]; then
  BRIEF_READER_REQUIRED=1 NODE_PATH=/tmp/browser/node_modules timeout 45s node scripts/preview-brief-reader.cjs
else
  NODE_PATH=/tmp/browser/node_modules timeout 25s node scripts/preview-brief-reader.cjs || echo "::warning::Browser preflight unavailable. Check live reader independently."
fi
