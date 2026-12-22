#!/usr/bin/env bash
# Offline film pipeline for a little-endian Linux machine with Cairo and libwebp.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p production/render
export FONTCONFIG_FILE="$PWD/production/movie/fonts.conf"
export XDG_CACHE_HOME="$PWD/production/render/cache"
mode=all
name=Dustshift
if [[ "${1:-}" == test ]]; then
  mode=test
  name=sample
fi
g++ -std=c++17 -O3 production/movie/film.cpp -o production/render/film -l:libcairo.so.2 -l:libwebp.so.7
cat engine.js paint.js type.js production/movie/stream.js production/movie/cut.js > production/render/trailer.cjs

node production/render/trailer.cjs 1920 1080 "$mode" | \
  production/render/film 1920 1080 | \
  ffmpeg -hide_banner -loglevel warning -y -f rawvideo -pix_fmt bgra -s 1920x1080 -framerate 30 -i - -an \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset fast -crf 17 -threads 5 -movflags +faststart -metadata title="DUSTSHIFT | Orbital Time Trials" \
  "production/render/$name.mp4"
echo "Film saved to production/render/$name.mp4"
