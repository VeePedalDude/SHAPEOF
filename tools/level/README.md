# Level builder
`plan.json` is the floor plan. `kit.py` cuts pieces out of KC's paintings. `build_level.py` draws the level.

    python3 tools/level/build_level.py
    cd tools/title && python3 build.py TEXTURES ../../game/title

To move a room, change its `rect` (left, top, right, bottom, in floor tiles). Doors sit on a wall line (`a` or `b`) at a spot. Furniture is placed near the end of `build_level.py`, as shares of each room.
If a room moves, change its `escape` rectangle too: that is how the treatment escape sees the same level.
