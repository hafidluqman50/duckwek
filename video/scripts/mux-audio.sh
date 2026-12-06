#!/usr/bin/env bash
# Mux the offline soundtrack onto a silent render. The SFX are transient (peak-to-loudness ~26 dB), so the track is
# raised and peak-limited instead of loudnorm'd: measured ~ -17/-18 LUFS integrated, true peak <= -1.4 dBTP.
# Usage: bash scripts/mux-audio.sh <silent.mp4> <audio.wav> <out.mp4>
# GAIN / LIMIT / LIMOPTS override the defaults. The scores (plan 0019 §3.6/§3.7) use: teaser GAIN=10dB LIMIT=0.75,
# gameplay GAIN=19dB LIMIT=0.7 LIMOPTS=attack=5:release=80:asc=1.
set -euo pipefail
in=$1; wav=$2; out=$3
ffmpeg -y -loglevel error -i "$in" -i "$wav" -map 0:v -map 1:a -c:v copy \
  -af "volume=${GAIN:-22dB},alimiter=limit=${LIMIT:-0.66}:${LIMOPTS:-attack=0.5:release=80}:level=false" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "${out%.mp4}.tmp.mp4"
mv "${out%.mp4}.tmp.mp4" "$out"
