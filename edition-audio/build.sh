#!/usr/bin/env bash
set -euo pipefail
work="${RUNNER_TEMP:?}/edition-narration"
# Leave three minutes inside the optional step for validation, copying media and activating pages.
export READER_SOURCE_DEADLINE=$(( $(date +%s) + 27*60 ))
python3.12 -m venv "$work/env"
"$work/env/bin/pip" --disable-pip-version-check install -q kokoro-onnx==0.6.1 lxml 'cryptography>=42'
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq ffmpeg
fi
"$work/env/bin/python" edition-audio/stage.py build/shadow "$TARGET_DATE" "$work/cache" \
  "run/shadow-runs/$TARGET_DATE/editorial/reader-sources.json"
