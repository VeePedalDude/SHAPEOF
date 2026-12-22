# Where things stand (2026-12-22)

**Done, waiting on KC's final look:** title screen. 12 versions of 3 scenes (corridor, stairwell, maze), 2:24 loop matched
to KC's intro music, now played on SHRUB through his Daisy pedals (`tools/audio/shrub`). Live page: https://claude.ai/artifact/RUmZwqKwSfkKvqfjCFHWEz (private to KC).

**Built, waiting on KC's look and listen:** the first room (call box, keypad, mirror, pill cup, patient chart, door) and the keypad music. The opening after New Game, from the ROM (`tools/opening/README.md`). Music for its three screens uses the title's
SHRUB sounds and pedals; the plucked sound in the first room is new and KC has not heard it.

**Usable:** Mara, Daniel and Morgan sprites, facing down-left, 3 frames each (`assets/art/characters`, made by `tools/make_sprites.py`).
Isometric walk test in `tools/walk_test`.

**Placeholders and things Claude added that KC has not approved:**
- Continue only shows a message. Past the first door there is only a "not built yet" card.
- The pill cup, wall mirror and open door in the room picture were drawn by Claude to match the art.
- Lit door windows with shadows passing behind them.

**Back views:** painted by Claude from the front sprites at KC's request (`tools/make_backs.py`). `tools/make_turns.py` builds the sheets the game uses: four true directions, never mirrored, because the
characters are lopsided. Mara's tentacle is her left arm; Morgan drags with the right and holds the book in the left; Daniel's plumb bob is on his left wrist.

**Next, KC to decide:** what a fight feels like, and whether South Observation (the ROM's next room) comes over next.

**Menus:** every one closes with the X at top right, Escape, or its own button. KC was stuck in them on 2026-12-22 and confirmed the X shows up after the fix; the cause was never reproduced, stale cached files suspected,
so `build.py` now stamps every file name. Always rebuild with it after changing anything in `opening/`.

**Our own synth** (`tools/music/synth`, KC's idea 2026-12-22, to stop depending on SHRUB): built, and all five songs remade with it by one command (`tools/audio/README.md`).
KC asked for grain octaves on the main melodies (NES Grain Shimmer into Ghost Doppler) and a finishing stage for phones (`tools/music/finish.py`); both built 2026-12-22. KC played it in his car: not enough bass, too precise, needs glue. Remixed the same day with real low end, a longer heartbeat, looser playing, tape warmth, a whole-mix compressor and one shared room (Grandfather). He then asked for the percussion at about half volume (done, measured in the finished title). Waiting for KC to approve it by ear; the game still plays the older music. KC asked for the whole rig as a single tool: `tools/music`, which also packs into one file with his pedals inside (`pack.py`).
The game still plays the SHRUB versions until KC says to switch.

**How KC wants to work:** the biggest risk is generic filler. KC supplies the specific details; ask for them rather than inventing.
