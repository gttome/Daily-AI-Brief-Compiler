#!/usr/bin/env bash
# Rehearse on a preserved editorial edition. Nothing from this directory is deployed.
set -euo pipefail
export TARGET_DATE=2026-12-06
history=08bff9fb45ef5384c1876cf79c77c69d95dc60e7
scratch=$(mktemp -d)
git fetch --no-tags --depth=1 origin "$history"
mkdir -p "$scratch/build/shadow/briefs/$TARGET_DATE"
for page in index.html latest.html "briefs/$TARGET_DATE/index.html"; do
  git show "$history:site/$page" > "$scratch/build/shadow/$page"
done
cp -R edition-audio "$scratch/"
cd "$scratch"
bash edition-audio/build.sh
receipt="build/shadow/briefs/$TARGET_DATE/audio/readiness.json"
node -e 'const r=require("./"+process.argv[1]);if(r.chapters<10||r.versions.length!==2)process.exit(1)' "$receipt"
"$RUNNER_TEMP/edition-narration/env/bin/python" edition-audio/test_edition.py
