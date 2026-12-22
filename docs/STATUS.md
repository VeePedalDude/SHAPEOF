# Where things stand (2026-12-22)

**Done, waiting on KC's final look:** title screen. 12 versions of 3 scenes (corridor, stairwell, maze), 2:24 loop matched
to KC's intro music, played on our own synth through his Daisy pedals (`tools/audio`, `tools/music`). Live page: https://claude.ai/artifact/RUmZwqKwSfkKvqfjCFHWEz (private to KC).

**Built, waiting on KC's look and listen:** the first room (call box, keypad, mirror, pill cup, patient chart, door) and the keypad music. The opening after New Game, from the ROM (`tools/opening/README.md`). Music for its three screens uses the title's
sounds and pedals; the plucked sound in the first room is new and KC has not heard it.

**Usable:** Mara, Daniel and Morgan sprites, facing down-left, 3 frames each (`assets/art/characters`, made by `tools/make_sprites.py`).
Isometric walk test in `tools/walk_test`.

**Placeholders and things Claude added that KC has not approved:**
- Continue only shows a message.
- **The rooms beyond Ward 03 are grey stand-ins** (marked PLACEHOLDER ROOM on screen), drawn by `ward.js` from the ROM's plan. Real rooms replace them one at a time, with KC.
- Which furniture the map shows in which room, tapping a map room for its name, and the drawer's stand-in picture.
- The pill cup, wall mirror and open door in the room picture were drawn by Claude to match the art.
- Lit door windows with shadows passing behind them.

**Back views:** painted by Claude from the front sprites at KC's request (`tools/make_backs.py`). `tools/make_turns.py` builds the sheets the game uses: four true directions, never mirrored, because the
characters are lopsided. Mara's tentacle is her left arm; Morgan drags with the right and holds the book in the left; Daniel's plumb bob is on his left wrist.

**The map (ward survey), built 2026-12-22:** button at top right, or M. Rules from the ROM: one lone room and "There is nothing beyond the room" until you leave it; then rooms fill in as you walk, locked doors show red, and the drawer in Supply Record holds a directory that
reveals the plan but not the rooms or locks. Look from KC's ward survey drawing (`tools/opening/make_map.py`). The plan (16 rooms, 20 doors) is at the top of `game/title/opening/ward.js`; change it there and map, doors and stand-ins follow.
Not carried over from the ROM: containment sealing, light switches, people, encounters, saving. The office's far doors stay shut until the Ward Adjudicant exists, so the staircase can't be reached.

**Layout, KC's pick 2026-12-22:** samples 1 and 3 from `tools/layout_samples`. The ward is one connected place the patient walks, but much bigger than the sample, for a sense of travel and discovery like old RPGs. Challenge rooms use a modified version of the first-person view; KC described them on 2026-12-22 (see DECISIONS); `tools/challenge_sample` is a playable sample waiting for his look. Its 2:00 timer, exit in the first room, shut doors random locking, the 3.5 second map (shows shut doors and the exit, not the item) and the diamond-shaped optional item are Claude's stand-ins, and the end lines come from his Pattern Reconciliation storyboard. 

**Everything joined up, 2026-12-22 (KC: "build up what we have so far"):** title, opening, first room, then KC's painted Ward 03 walked with a following camera (it covers four rooms of the plan: South Observation, Nurses Station, both Patient Room 01), then grey rooms, the key, the treatment room escape (`challenge.js`), and the Charge Nurse's office.
One whole path: cell keypad, Ward 03, far door keypad, Containment A, Maintenance Passage (key), back to Containment A, Treatment Room, office. Claude's stand-in choices: where the key is and that it opens the office, which doors lock at random (every 35 to 80 s, X doors, never the ones in sight; keypads always reopen them), which plan door each painted door is, the grey treatment frame and desk.
Two procedures a level, one level-up a level; Level shows in the chart but does nothing yet. The nurse shows KC's credentials picture and "The fight is not built yet." Nothing is saved between visits. One plan door (Containment A to Nurses Station) was removed because the painting has four doors.
`tools/layout_samples` and `tools/challenge_sample` are the earlier test pages; the game has its own copy of the escape.

**Next:** the rest of the level, one room at a time. KC wants to be walked through it step by step; he called the first attempt "potato quality". Start with South Observation. Still open: what a fight feels like.

**Menus:** every one closes with the X at top right, Escape, or its own button. KC was stuck in them on 2026-12-22 and confirmed the X shows up after the fix; the cause was never reproduced, stale cached files suspected,
so `build.py` now stamps every file name. Always rebuild with it after changing anything in `opening/`.

**Our own synth** (`tools/music/synth`, KC's idea 2026-12-22, to stop depending on SHRUB): built, and all five songs remade with it by one command (`tools/audio/README.md`).
KC asked for grain octaves on the main melodies (NES Grain Shimmer into Ghost Doppler) and a finishing stage for phones (`tools/music/finish.py`); both built 2026-12-22. KC played it in his car: not enough bass, too precise, needs glue. Remixed the same day with real low end, a longer heartbeat, looser playing, tape warmth, a whole-mix compressor and one shared room (Grandfather). He then asked for the percussion at about half volume (done, measured in the finished title). KC asked for the whole rig as a single tool: `tools/music`, which also packs into one file with his pedals inside (`pack.py`).
KC said yes to switching on 2026-12-22: the game now plays all five new songs. The SHRUB recordings are no longer used.

**How KC wants to work:** the biggest risk is generic filler. KC supplies the specific details; ask for them rather than inventing.
