#!/usr/bin/env bash
set -euo pipefail
work="${RUNNER_TEMP:?}/edition-narration"
python3.12 -m venv "$work/env"
"$work/env/bin/pip" --disable-pip-version-check install -q kokoro-onnx==0.6.1 lxml
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq ffmpeg
fi
"$work/env/bin/python" edition-audio/stage.py build/shadow "$TARGET_DATE" "$work/cache" \
  "run/shadow-runs/$TARGET_DATE/editorial/reader-sources.json"
