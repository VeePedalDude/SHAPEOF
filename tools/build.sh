#!/bin/sh
# Rebuilds the playable page. Always run it after changing anything in game/title/opening or tools/title/template.html (it renames every file so phones never keep old ones).
# sh tools/build.sh level   also rebuilds the level from tools/level first.
set -e
[ "$1" = level ] && python3 tools/level/build_level.py
cd tools/title && python3 build.py ../../.work/textures ../../game/title && echo built game/title/index.html
