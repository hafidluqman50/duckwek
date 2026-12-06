#!/usr/bin/env bash
# Renders all six launch videos (silent), then muxes the offline soundtrack (public/audio/*.wav, run `npm run sfx` first) via scripts/mux-audio.sh.
# Usage: bash scripts/render-all.sh [outDir]   (default ../../duckwek-demo-video/launch)
# Set REMOTION_BROWSER to a local Chrome/Chromium if Remotion cannot download its headless shell.
set -euo pipefail
OUT=${1:-../../duckwek-demo-video/launch}
mkdir -p "$OUT" out
BROWSER=${REMOTION_BROWSER:-}
EXTRA=()
[ -n "$BROWSER" ] && EXTRA=(--browser-executable="$BROWSER")
for id in teaser-9x16 teaser-16x9 launch-9x16 launch-16x9 gameplay-9x16 gameplay-16x9 story-9x16 story-16x9; do
  name=${id%%-*}
  if [ ! -f "out/$id.silent.mp4" ]; then
    npx remotion render src/index.ts "$id" "out/$id.tmp.mp4" --muted --log=error "${EXTRA[@]}"
    mv "out/$id.tmp.mp4" "out/$id.silent.mp4"
  fi
  case $name in
    teaser) GAIN=12dB LIMIT=0.75 LIMOPTS=attack=5:release=80:asc=1 bash scripts/mux-audio.sh "out/$id.silent.mp4" "public/audio/$name.wav" "$OUT/$id.mp4" ;;
    gameplay) GAIN=19dB LIMIT=0.7 LIMOPTS=attack=5:release=80:asc=1 bash scripts/mux-audio.sh "out/$id.silent.mp4" "public/audio/$name.wav" "$OUT/$id.mp4" ;;
    story) GAIN=20dB LIMIT=0.7 LIMOPTS=attack=5:release=50 bash scripts/mux-audio.sh "out/$id.silent.mp4" "public/audio/$name.wav" "$OUT/$id.mp4" ;;
    *) bash scripts/mux-audio.sh "out/$id.silent.mp4" "public/audio/$name.wav" "$OUT/$id.mp4" ;;
  esac
  echo "done $id"
done
