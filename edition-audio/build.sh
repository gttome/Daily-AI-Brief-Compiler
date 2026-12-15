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
"$work/env/bin/python" edition-audio/pages_model.py "${BRIEF_STAGE_DIR:-build/shadow}" "$TARGET_DATE" "$work/cache"
renderer=("$work/env/bin/python")
if [[ "${READER_OFFLINE_RENDER:-0}" == 1 ]]; then
  # Download and hash-check only the public model files before exposing any edition text.
  PYTHONPATH=edition-audio "$work/env/bin/python" - "$work/cache" <<'PYMODEL'
import sys
from pathlib import Path
from model_assets import MODEL, MODELS, checked_file
for name, (remote, digest) in MODELS.items():
    checked_file(Path(sys.argv[1]) / name, MODEL + remote, digest)
PYMODEL
  # This invocation shares files with the runner but has no external network interfaces.
  renderer=(sudo unshare --net -- sudo -u "$(id -un)" env "BRIEF_SITES=${BRIEF_SITES:-0}" "READER_SOURCE_DEADLINE=$READER_SOURCE_DEADLINE" "BRIEF_RELEASE_PENDING=${BRIEF_RELEASE_PENDING:-0}" "READER_PRESERVE_HISTORY=${READER_PRESERVE_HISTORY:-0}" "$work/env/bin/python")
fi
"${renderer[@]}" edition-audio/stage.py "${BRIEF_STAGE_DIR:-build/shadow}" "$TARGET_DATE" "$work/cache" \
  "run/shadow-runs/$TARGET_DATE/editorial/reader-sources.json"
