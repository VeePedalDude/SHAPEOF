# Title screen

`game/title/` is the built, playable copy (serve the folder over http; opening the file directly blocks its sound).
Edit `template.html`, never the built page. To rebuild, from this folder:

    ART=../../reference/archive_2026-12-21/04_Artwork
    python3 textures.py "$ART" /tmp/w1
    python3 relief.py /tmp/w1 /tmp/w2
    python3 packs.py /tmp/w2 ../../assets/source/textures /tmp/w3
    python3 build.py /tmp/w3 ../../game/title

Needs Python with numpy, Pillow, opencv-python and OpenEXR. title.mp3 comes from `tools/audio/shrub`; `loop_audio.py` made the older version from the original intro WAV.
Settings (running order, shot length, pulse, bleeding, detail) are at the top of the script in `template.html`.
Open the page with `#hold` and call `__frame(seconds)` to look at any single moment.
Always let it run live past 2:24 after a change: a still-frame check once missed a crash.
