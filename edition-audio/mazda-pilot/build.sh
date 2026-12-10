#!/usr/bin/env bash
set -euo pipefail
work="$RUNNER_TEMP/mazda-pilot"
python3 -m venv "$work/env"
"$work/env/bin/pip" install -q kokoro-onnx==0.6.1 lxml
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; fi
PYTHONPATH=edition-audio "$work/env/bin/python" - "$work/models" <<'PY'
import sys
from pathlib import Path
from model_assets import MODEL, MODELS, checked_file
for name,(remote,digest) in MODELS.items():
    checked_file(Path(sys.argv[1])/name, MODEL+remote, digest)
PY
if [[ "${1:-}" == trends ]]; then
  sudo unshare --net -- sudo -u "$(id -un)" "$work/env/bin/python" edition-audio/publish_dec10_trends.py build/patched "$work/models" build/reading-copy-receipt.json
  exit 0
fi
if [[ "${1:-}" == transitions ]]; then
  sudo unshare --net -- sudo -u "$(id -un)" "$work/env/bin/python" edition-audio/publish_dec10_transitions.py build/patched "$work/models" build/reading-copy-receipt.json
  exit 0
fi
if [[ "${1:-}" == videos ]]; then
  sudo unshare --net -- sudo -u "$(id -un)" "$work/env/bin/python" edition-audio/correct_dec10_videos.py build/patched "$work/models" build/reading-copy-receipt.json
  exit 0
fi
if [[ "${1:-}" == all ]]; then
  sudo unshare --net -- sudo -u "$(id -un)" "$work/env/bin/python" edition-audio/publish_dec10_podcasts.py build/patched "$work/models" build/reading-copy-receipt.json
  exit 0
fi
sudo unshare --net -- sudo -u "$(id -un)" "$work/env/bin/python" edition-audio/mazda-pilot/render.py "$work/models" "$work/recordings"
python3 edition-audio/mazda-pilot/stage.py build/patched "$work/recordings" build/reading-copy-receipt.json
