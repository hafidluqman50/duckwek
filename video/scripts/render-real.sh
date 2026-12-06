#!/usr/bin/env bash
# Renders the real-component captures for the gameplay video (plan 0019 v1.5). Must run with concurrency 1:
# the app's canvas layers keep state between frames, so frames are rendered in order in one tab.
set -euo pipefail
EXTRA=()
[ -n "${REMOTION_BROWSER:-}" ] && EXTRA=(--browser-executable="$REMOTION_BROWSER")
npx remotion render src/index.ts phone-app public/real/phone.tmp.mp4 --muted --concurrency=1 --scale=2 --log=error "${EXTRA[@]}"
mv public/real/phone.tmp.mp4 public/real/phone.mp4
npx remotion render src/index.ts stage-app public/real/stage.tmp.mp4 --muted --concurrency=1 --log=error "${EXTRA[@]}"
mv public/real/stage.tmp.mp4 public/real/stage.mp4
echo real-done
