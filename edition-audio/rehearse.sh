#!/usr/bin/env bash
# Rehearse on a preserved editorial edition. Nothing from this directory is deployed.
set -euo pipefail
export TARGET_DATE=2026-12-06
history=08bff9fb45ef5384c1876cf79c77c69d95dc60e7
scratch=$(mktemp -d)
repo=$PWD
git fetch --no-tags --depth=1 origin "$history"
mkdir -p "$scratch/build/shadow/briefs/$TARGET_DATE"
for page in index.html latest.html "briefs/$TARGET_DATE/index.html"; do
  git show "$history:site/$page" > "$scratch/build/shadow/$page"
done
cp -R edition-audio "$scratch/"
cd "$scratch"
sources="run/shadow-runs/$TARGET_DATE/editorial"
mkdir -p "$sources"
cat > "$sources/reader-sources.json" <<'JSON'
{"edition_date":"2026-12-06","articles":{"dab-story-compiler-2026-12-06-dec06-e1-revise-one-scene":{"url":"https://www.langchain.com/blog/goal-oriented-agent-improvement-langsmith-engine","permission":"Original rehearsal recording, isolated test only","paragraphs":["This is an original test recording for the Brief reader.","The second passage tests spoken AI and AWS initialisms.", "Pretraining teaches a model to predict patterns. Both parts of that word should be clear when you listen at normal speed.", "This last passage gives the listener room to jump forward fifteen seconds, jump back, and continue from a paused position."]}}}
JSON
bash edition-audio/build.sh
receipt="build/shadow/briefs/$TARGET_DATE/audio/readiness.json"
node -e 'const r=require("./"+process.argv[1]);if(r.chapters<10||r.versions.length!==2||r.source_recordings!==1)process.exit(1)' "$receipt"
"$RUNNER_TEMP/edition-narration/env/bin/python" edition-audio/test_edition.py
mkdir -p browser
ln -s "$scratch/build/shadow" browser/Daily-AI-Brief-Compiler
node "$repo/edition-audio/check-player.cjs" "$scratch/browser"
