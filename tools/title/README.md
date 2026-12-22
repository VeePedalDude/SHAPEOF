# Title screen

Rebuild (OUT must also hold title.mp3):

    python3 textures.py ARTWORK_DIR work/1
    python3 relief.py work/1 work/2
    python3 packs.py work/2 PACK_DIR work/3
    python3 build.py work/3 ../../assets/art/characters OUT

Settings to tweak (shot length, detail, relief, colours) are at the top of the script in template.html.
