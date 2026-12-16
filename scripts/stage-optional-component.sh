#!/usr/bin/env bash
# Keep the verified input untouched until the entire optional step succeeds.
set -euo pipefail
kind=$1
case "$kind" in
  trends) tree=build/current ;;
  audio) tree=build/shadow ;;
  *) exit 2 ;;
esac
shift
[[ "$TARGET_DATE" =~ ^20[0-9]{2}-[0-9]{2}-[0-9]{2}$ && -s "$tree/briefs/$TARGET_DATE/index.html" ]] || exit 2
required=false
if [[ $kind == trends && ! $TARGET_DATE < 2026-12-17 ]]; then required=true; fi
work=$(mktemp -d build/component.XXXXXXXX) || { echo "::warning::No staging space for $kind"; if $required; then exit 1; fi; exit 0; }
candidate="$work/site"
cleanup(){ rm -rf -- "$work/site"; }
trap cleanup EXIT
# Publishing scripts receive an independent tree. A timeout cannot alter the original.
export BRIEF_STAGE_DIR="$candidate"
result=DEFERRED
if cp -a --reflink=auto "$tree" "$candidate" && "$@" &&
   test -s "$candidate/index.html" && test -s "$candidate/latest.html" &&
   test -s "$candidate/briefs/$TARGET_DATE/index.html"; then
  mv "$tree" "$work/previous"
  if mv "$candidate" "$tree"; then
    result=STAGED
    rm -rf -- "$work/previous" || :
  else
    mv "$work/previous" "$tree"
  fi
fi
if [[ "$result" == DEFERRED ]]; then
  echo "::warning::$kind deferred. Original written release preserved."
fi
printf '%s\n' "$result" > "build/optional-$kind" || :
echo "$kind $result"
if $required; then
  [[ $result == STAGED && -s "$tree/briefs/$TARGET_DATE/trending-topics/index.html" ]] || {
    echo "::error::Repair the dated ranking before audio staging"
    exit 1
  }
fi
