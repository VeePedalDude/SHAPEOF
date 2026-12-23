#!/bin/sh
# Everything a fresh machine needs to build and test the game. Run from the repo root: sh tools/setup.sh
# Makes .work/ (not in git): .work/textures for the title page, .work/node for the test browser's copies of three.js and the fonts.
set -e
python3 -c "import cv2, numpy, scipy, PIL, OpenEXR, playwright" 2>/dev/null || pip install --break-system-packages -q numpy scipy pillow opencv-python-headless OpenEXR playwright
mkdir -p .work/node .work/shots; R=$(pwd)
if [ ! -f .work/textures/wreck.webp ]; then cd tools/title; python3 textures.py ../../reference/archive_2026-12-21/04_Artwork "$R/.work/w1"; python3 relief.py "$R/.work/w1" "$R/.work/w2"; python3 packs.py "$R/.work/w2" ../../assets/source/textures "$R/.work/textures"; cd "$R"; rm -rf .work/w1 .work/w2; fi
[ -d .work/node/node_modules/three ] || npm install --silent --prefix .work/node three@0.128.0 @fontsource/silkscreen @fontsource/vt323 @fontsource/cinzel
python3 -c "from playwright.sync_api import sync_playwright as s; p=s().start(); p.chromium.launch().close(); p.stop()" 2>/dev/null || python3 -m playwright install chromium
echo ready
