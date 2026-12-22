#!/usr/bin/env bash
# Regenerate the 24 scenery textures in the game asset folder.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p render ../assets
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-6}"
if command -v magick >/dev/null; then encode=magick; else encode=convert; fi

for source in world land cliffs; do
  g++ -std=c++17 -fopenmp -O3 -ffast-math "$source.cpp" -o "render/$source"
done

for n in 0 1 2; do
  echo "Rendering course $((n+1))"
  render/world "$n"
  render/land "$n"
  "$encode" -size 3600x1000 -depth 8 "rgba:render/sky$n.rgba" -quality 94 "../assets/sky$n.webp"
  for k in 0 1 2; do
    "$encode" -size 3600x460 -depth 8 "rgba:render/land$k$n.rgba" -quality 89 "../assets/land$k$n.webp"
  done
done
"$encode" -size 2400x840 -depth 8 rgba:render/apron0.rgba -quality 82 ../assets/apron.webp

render/cliffs
for f in render/crag*.rgba; do
  "$encode" -size 800x664 -depth 8 "rgba:$f" -resize 512x -quality 80 "../assets/$(basename "$f" .rgba).webp"
done
"$encode" -size 1100x418 -depth 8 rgba:render/grit0.rgba -quality 68 ../assets/grit.webp
echo "Finished the scenery. Run node build.cjs from the project root."
